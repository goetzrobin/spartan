#!/usr/bin/env node
/**
 * Fails when a change weakens a check instead of passing it: a lint rule turned off, a suppression
 * comment, explicit `any`, a disabled or deleted test, a raised baseline, a parity trace moved out of
 * scope, a story deleted, a strict flag turned off, a CI step softened, or an edit to this tool or the
 * agent rules. Only the diff is judged, so what the base already has is never a finding.
 *
 *   node tools/tamper/tamper.mjs --base <git ref> [--head <git ref>] [--json]
 *
 * A finding passes only when tools/tamper/approvals.json names it and that file was changed by one of
 * its owners. See tools/tamper/README.md.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyApprovals, approvalEntry, approvalStatus } from './lib/approvals.mjs';
import { baselineFindings } from './lib/baselines.mjs';
import { eslintFindings } from './lib/eslint.mjs';
import { APPROVALS, SINCE } from './lib/findings.mjs';
import { changes, commitsTouching, resolveBase, show } from './lib/git.mjs';
import { lineFindings } from './lib/lines.mjs';
import { parityFindings } from './lib/parity.mjs';
import { protectedFindings, removedFindings } from './lib/removed.mjs';
import { testConfigFindings, testFindings } from './lib/tests.mjs';
import { tsconfigFindings } from './lib/tsconfig.mjs';
import { workflowFindings } from './lib/workflows.mjs';

const TOOL = 'tools/tamper/tamper.mjs';

function reader(cwd, rev) {
	const cache = new Map();
	return (file) => {
		if (!cache.has(file)) cache.set(file, show(cwd, rev, file));
		return cache.get(file);
	};
}

function dedupe(findings) {
	const byKey = new Map();
	for (const item of findings) {
		const key = `${item.kind}\0${item.file}\0${item.line}\0${item.fingerprint}`;
		const seen = byKey.get(key);
		if (seen) seen.detail = [...new Set([...seen.detail.split(', '), item.detail])].join(', ');
		else byKey.set(key, { ...item });
	}
	return [...byKey.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

/**
 * Every tamper finding between `base` and `head`. The base is moved up to the commit in
 * tools/tamper/since (read from the base, or from the head while the base has no tool yet).
 */
export async function findTamper({ cwd, base: computed, head = 'HEAD', extraOwners = [] }) {
	const toolAtBase = show(cwd, computed, TOOL) !== null;
	const since = show(cwd, toolAtBase ? computed : head, SINCE)?.trim();
	const { base, excludes, note } = resolveBase(cwd, computed, since, head);
	const list = changes(cwd, base, head);
	const before = reader(cwd, base);
	const after = reader(cwd, head);
	const findings = [
		...lineFindings(list),
		...testFindings(list, before, after),
		...testConfigFindings(list, before, after),
		...baselineFindings(list, before, after),
		...parityFindings(list, before, after),
		...tsconfigFindings(list, before, after),
		...workflowFindings(list, before, after),
		...removedFindings(list, before, after),
		...protectedFindings(list, after, { bootstrap: before(TOOL) === null }),
		...(await eslintFindings(cwd, base, head, list)),
	];
	const status = approvalStatus({
		baseText: before(APPROVALS),
		headText: after(APPROVALS),
		commits: commitsTouching(cwd, head, excludes, APPROVALS),
		extraOwners,
	});
	const { open, approved } = applyApprovals(dedupe([...findings, ...status.findings]), status.approvals);
	return { base, note, changed: list.length, open, approved };
}

function print({ base, note, changed, open, approved }) {
	console.log(`tamper: ${changed} files changed since ${base.slice(0, 12)}`);
	if (note) console.log(`tamper: ${note}`);
	for (const item of approved) {
		console.log(
			`approved  ${item.file}:${item.line}  ${item.kind}  (${item.approval.approvedBy}: ${item.approval.reason})`,
		);
	}
	for (const item of open) {
		console.log(`\n${item.file}:${item.line}  ${item.kind}  (${item.detail})`);
		console.log(`  ${item.text}`);
		const { kind, file, fingerprint } = approvalEntry(item);
		console.log(`  sign-off: ${JSON.stringify({ kind, file, fingerprint })}`);
	}
	if (open.length === 0) {
		console.log('tamper: no check was weakened.');
		return;
	}
	console.log(
		[
			'',
			`tamper: ${open.length} finding(s) weaken a check.`,
			'Fix the code instead of the check. If the check itself is wrong, stop and ask the repo owner.',
			'Only the owner can sign a finding off: they add its sign-off line, with "reason" and',
			'"approvedBy", to "approvals" in tools/tamper/approvals.json in a commit of their own (an',
			'email listed in "owners", no AI trailer). See tools/tamper/README.md.',
		].join('\n'),
	);
}

async function main() {
	const args = process.argv.slice(2);
	const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
	const base = option('--base');
	if (!base) {
		console.error('usage: node tools/tamper/tamper.mjs --base <git ref> [--head <git ref>] [--json]');
		process.exit(2);
	}
	const cwd = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
	const extraOwners = (process.env.TAMPER_OWNERS ?? '').split(/[\s,]+/).filter(Boolean);
	const result = await findTamper({ cwd, base, head: option('--head') ?? 'HEAD', extraOwners });
	if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
	else print(result);
	process.exitCode = result.open.length > 0 ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
