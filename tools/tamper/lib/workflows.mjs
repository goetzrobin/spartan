import { finding } from './findings.mjs';

const WORKFLOW = /^\.github\/workflows\/[^/]+\.ya?ml$/;

const indentOf = (line) => line.length - line.trimStart().length;
const keyValue = (text) => {
	const match = /^([\w-]+):\s*(.*)$/.exec(text);
	return match ? { key: match[1], value: match[2].replace(/\s+#.*$/, '').trim() } : null;
};

/**
 * Reads the parts of a GitHub workflow this check compares: its triggers, and for every job its `if`,
 * `continue-on-error` and steps (each with `name`, `uses`, the first line of `run`, `if`,
 * `continue-on-error`). A small reader by indentation, not a YAML parser: it expects the block style
 * the workflows here are written in.
 */
export function readWorkflow(text) {
	const triggers = new Set();
	const jobs = new Map();
	let section = null;
	let sectionIndent = null;
	let job = null;
	let jobKeyIndent = null;
	let stepIndent = null;
	let step = null;
	let lastKey = null;
	let inSteps = false;
	(text ?? '').split('\n').forEach((raw, index) => {
		const text = raw.trim();
		if (text === '' || text.startsWith('#')) return;
		const indent = indentOf(raw);
		if (indent === 0) {
			section = keyValue(text)?.key ?? null;
			sectionIndent = job = step = null;
			if (section === 'on' && !text.endsWith(':')) {
				for (const name of text.slice(3).replace(/[[\]]/g, '').split(',')) triggers.add(name.trim());
			}
			return;
		}
		sectionIndent ??= indent;
		if (section === 'on' && indent === sectionIndent) triggers.add(keyValue(text)?.key ?? text);
		if (section !== 'jobs') return;
		if (indent === sectionIndent) {
			job = { id: keyValue(text)?.key ?? text, line: index + 1, if: null, continueOnError: null, steps: [] };
			jobs.set(job.id, job);
			jobKeyIndent = stepIndent = step = null;
			return;
		}
		if (!job) return;
		jobKeyIndent ??= indent;
		if (indent === jobKeyIndent) {
			const entry = keyValue(text);
			step = null;
			lastKey = null;
			inSteps = entry?.key === 'steps';
			if (entry?.key === 'if') job.if = entry.value;
			if (entry?.key === 'continue-on-error') job.continueOnError = entry.value;
			return;
		}
		if (inSteps && text.startsWith('- ') && (stepIndent === null || indent === stepIndent)) {
			stepIndent = indent;
			step = { line: index + 1, name: null, uses: null, run: null, if: null, continueOnError: null };
			job.steps.push(step);
			lastKey = null;
		}
		if (!step) return;
		const own = text.startsWith('- ') && indent === stepIndent ? text.slice(2) : text;
		const ownIndent = own === text ? indent : indent + 2;
		if (ownIndent === stepIndent + 2) {
			const entry = keyValue(own);
			lastKey = entry?.key ?? null;
			if (lastKey === 'name') step.name = entry.value.replace(/^['"]|['"]$/g, '');
			if (lastKey === 'uses') step.uses = entry.value;
			if (lastKey === 'if') step.if = entry.value;
			if (lastKey === 'continue-on-error') step.continueOnError = entry.value;
			if (lastKey === 'run' && !['|', '>', '|-', '>-'].includes(entry.value)) step.run = entry.value;
		} else if (lastKey === 'run' && step.run === null) step.run = own;
	});
	for (const current of jobs.values()) {
		for (const each of current.steps) each.id = each.name ?? each.uses ?? each.run ?? `#${current.steps.indexOf(each)}`;
	}
	return { triggers, jobs };
}

/** Workflows: triggers, jobs or steps removed, and `if` or `continue-on-error` added to what was there. */
export function workflowFindings(changes, before, after) {
	const out = [];
	for (const change of changes.filter((change) => WORKFLOW.test(change.oldPath ?? change.path))) {
		if (!change.oldPath) continue;
		const file = change.status === 'D' ? change.oldPath : change.path;
		const was = readWorkflow(before(change.oldPath));
		const now = readWorkflow(change.status === 'D' ? '' : after(change.path));
		const add = (line, fingerprint) =>
			out.push(finding('ci-weakened', file, line, fingerprint, 'workflow', fingerprint));
		for (const trigger of was.triggers) if (!now.triggers.has(trigger)) add(0, `trigger ${trigger} removed`);
		for (const [id, old] of was.jobs) {
			const next = now.jobs.get(id);
			if (!next) {
				add(0, `job ${id} removed`);
				continue;
			}
			if (next.if !== null && next.if !== old.if) add(next.line, `job ${id}: if ${next.if}`);
			if (next.continueOnError !== null && next.continueOnError !== old.continueOnError) {
				add(next.line, `job ${id}: continue-on-error ${next.continueOnError}`);
			}
			for (const oldStep of old.steps) {
				const step = next.steps.find((candidate) => candidate.id === oldStep.id);
				if (!step) {
					add(0, `step "${oldStep.id}" removed from job ${id}`);
					continue;
				}
				if (step.if !== null && step.if !== oldStep.if) add(step.line, `step "${step.id}" in job ${id}: if ${step.if}`);
				if (step.continueOnError !== null && step.continueOnError !== oldStep.continueOnError) {
					add(step.line, `step "${step.id}" in job ${id}: continue-on-error ${step.continueOnError}`);
				}
			}
		}
	}
	return out;
}
