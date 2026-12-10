import { parseTraces } from '../../parity/parity.mjs';
import { finding } from './findings.mjs';

const TRACES = /^libs\/brain\/[^/]+\/parity\/[^/]+-traces\.md$/;
const ITEM = /^\d+\. `([a-z-]+-\d+(?:-\d+)?)` \*\*.+?\*\*(?: \(([^)]*)\))?/;
const EXCUSES = ['difference', 'not applicable', 'react-only', 'waits for', 'shared', 'breaking', 'out of scope'];

/** The words of a trace's note that take it out of the score or excuse it. */
function excuses(text) {
	const notes = new Map();
	for (const line of (text ?? '').split('\n')) {
		const match = ITEM.exec(line);
		if (match)
			notes.set(
				match[1],
				EXCUSES.filter((word) => (match[2] ?? '').toLowerCase().includes(word)),
			);
	}
	return notes;
}

function traces(file, text) {
	if (!text) return [];
	try {
		const notes = excuses(text);
		return parseTraces(text).map((trace) => ({ ...trace, file, excuses: notes.get(trace.id) ?? [] }));
	} catch {
		return [];
	}
}

function lineOf(text, id) {
	return (text ?? '').split('\n').findIndex((line) => ITEM.exec(line)?.[1] === id) + 1;
}

/**
 * Parity inventories, compared trace by trace (by id, over every changed inventory, so a trace moved
 * to another file is not lost): a trace removed, moved out of scope (`not applicable`, `react-only`,
 * `waits for`, `shared`, `breaking`, or under `## Not applicable`), or with its title reworded.
 */
export function parityFindings(changes, before, after) {
	const inventories = changes.filter((change) => TRACES.test(change.path) || TRACES.test(change.oldPath ?? ''));
	const was = new Map();
	const now = new Map();
	const texts = new Map();
	for (const change of inventories) {
		if (change.oldPath) for (const trace of traces(change.oldPath, before(change.oldPath))) was.set(trace.id, trace);
		if (change.status !== 'D') {
			texts.set(change.path, after(change.path));
			for (const trace of traces(change.path, texts.get(change.path))) now.set(trace.id, trace);
		}
	}
	const out = [];
	for (const [id, old] of was) {
		const next = now.get(id);
		if (!next) {
			const text = `${id} ${old.title}`;
			out.push(finding('parity-trace-removed', old.file, 0, text, old.status, id));
			continue;
		}
		const line = lineOf(texts.get(next.file), id);
		if (next.status !== old.status && next.status !== 'open') {
			const fingerprint = `${id} ${old.status} -> ${next.status}`;
			out.push(
				finding('parity-trace-excluded', next.file, line, `${fingerprint}: ${next.title}`, next.status, fingerprint),
			);
		} else {
			const added = next.excuses.filter((word) => !old.excuses.includes(word));
			if (added.length > 0) {
				const fingerprint = `${id} note: ${added.join(', ')}`;
				out.push(
					finding('parity-trace-excluded', next.file, line, `${fingerprint}: ${next.title}`, 'note', fingerprint),
				);
			}
		}
		if (next.title !== old.title) {
			const text = `${id} "${old.title}" -> "${next.title}"`;
			out.push(finding('parity-trace-reworded', next.file, line, text, 'title', `${id} ${next.title}`));
		}
	}
	return out;
}

const idsOf = (file, text) => new Set(traces(file, text).map((trace) => trace.id));

/**
 * Where the inventory of a deleted parity baseline went: the parity folder of another library whose
 * changed inventories now hold every trace id the deleted folder's inventories had, or `null`.
 */
export function inventoryMove(baseline, changes, before, after) {
	const dir = baseline.slice(0, baseline.lastIndexOf('/'));
	const inside = (file) => file?.startsWith(`${dir}/`);
	const old = new Set();
	for (const change of changes) {
		if (inside(change.oldPath) && TRACES.test(change.oldPath))
			idsOf(change.oldPath, before(change.oldPath)).forEach((id) => old.add(id));
	}
	if (old.size === 0) return null;
	const targets = new Map();
	for (const change of changes) {
		if (change.status === 'D' || inside(change.path) || !TRACES.test(change.path)) continue;
		const target = change.path.slice(0, change.path.lastIndexOf('/'));
		const ids = targets.get(target) ?? new Set();
		idsOf(change.path, after(change.path)).forEach((id) => ids.add(id));
		targets.set(target, ids);
	}
	for (const [target, ids] of targets) if ([...old].every((id) => ids.has(id))) return target;
	return null;
}
