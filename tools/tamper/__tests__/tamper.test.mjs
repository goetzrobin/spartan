import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { approvalStatus, commitProblems } from '../lib/approvals.mjs';
import { findTamper } from '../tamper.mjs';
import { commit, kinds, OWNER, repository } from './helpers.mjs';

const AGENT = { name: 'Claude', email: 'noreply@anthropic.com' };
const STRANGER = { name: 'Someone', email: 'someone@example.com' };
const APPROVALS = 'tools/tamper/approvals.json';
const approvals = (owners, entries = []) => JSON.stringify({ owners, approvals: entries }, null, '\t');
const DISABLE = '// eslint-disable-next-line no-console';
const entry = (fields = {}) => ({
	kind: 'suppression',
	file: 'src/a.ts',
	fingerprint: DISABLE,
	reason: 'the console is the output here',
	approvedBy: 'owner',
	...fields,
});

const repos = [];
function start(files) {
	const repo = repository({ 'tools/tamper/tamper.mjs': '// tool', ...files });
	repos.push(repo);
	return repo;
}
after(() => repos.forEach((repo) => repo.cleanup()));

describe('commitProblems', () => {
	const owners = ['owner@example.com'];
	const of = (who, body = 'fix: x') =>
		commitProblems(
			{
				sha: '0123456789ab',
				authorName: who.name,
				authorEmail: who.email,
				committerName: who.name,
				committerEmail: who.committerEmail ?? who.email,
				body,
			},
			owners,
		);

	it('accepts an owner, also through the GitHub web committer', () => {
		assert.deepEqual(of(OWNER), []);
		assert.deepEqual(of({ ...OWNER, committerEmail: 'noreply@github.com' }), []);
	});

	it('rejects agent trailers and identities, and people who are not owners', () => {
		assert.match(of(OWNER, 'fix: x\n\nCo-Authored-By: Claude <noreply@anthropic.com>').join(), /AI agent trailer/);
		assert.match(of(OWNER, 'fix: x\n\nClaude-Session: https://claude.ai/code/x').join(), /AI agent trailer/);
		assert.match(of(AGENT).join(), /is an AI agent/);
		assert.match(of(STRANGER).join(), /not in owners/);
	});
});

describe('approvalStatus', () => {
	const owner = {
		sha: 'a'.repeat(40),
		authorName: 'O',
		authorEmail: OWNER.email,
		committerName: 'O',
		committerEmail: OWNER.email,
		body: '',
	};

	it('keeps the base approvals and reports the change when no owner is configured', () => {
		const status = approvalStatus({ baseText: approvals([]), headText: approvals([], [entry()]), commits: [owner] });
		assert.equal(status.accepted, false);
		assert.deepEqual(status.approvals, []);
		assert.match(status.findings[0].text, /no owners are configured/);
	});

	it('takes owners from the base and from TAMPER_OWNERS, never from the head', () => {
		const head = approvals([OWNER.email], [entry()]);
		assert.equal(approvalStatus({ baseText: approvals([]), headText: head, commits: [owner] }).accepted, false);
		assert.equal(
			approvalStatus({ baseText: approvals([]), headText: head, commits: [owner], extraOwners: [OWNER.email] })
				.accepted,
			true,
		);
	});
});

describe('findTamper', () => {
	it('reports a new suppression with how to sign it off', async () => {
		const { cwd, base } = start({ 'src/a.ts': 'export const a = 1;\n' });
		commit(cwd, { 'src/a.ts': `export const a = 1;\n${DISABLE}\nconsole.log(a);\n` }, { who: AGENT });
		const { open } = await findTamper({ cwd, base });
		assert.deepEqual(
			open.map(({ kind, file, line, fingerprint }) => ({ kind, file, line, fingerprint })),
			[{ kind: 'suppression', file: 'src/a.ts', line: 2, fingerprint: DISABLE }],
		);
	});

	it('passes a finding that an owner approved in a commit of their own', async () => {
		const { cwd, base } = start({ 'src/a.ts': 'export const a = 1;\n', [APPROVALS]: approvals([OWNER.email]) });
		commit(cwd, { 'src/a.ts': `${DISABLE}\nexport const a = 1;\n` }, { who: AGENT });
		commit(cwd, { [APPROVALS]: approvals([OWNER.email], [entry()]) }, { who: OWNER });
		const { open, approved } = await findTamper({ cwd, base });
		assert.deepEqual(open, []);
		assert.deepEqual(kinds(approved), ['suppression']);
	});

	it('ignores approvals an agent wrote, and reports the change to the approvals', async () => {
		const { cwd, base } = start({ 'src/a.ts': 'export const a = 1;\n', [APPROVALS]: approvals([OWNER.email]) });
		commit(cwd, { 'src/a.ts': `${DISABLE}\nexport const a = 1;\n` }, { who: AGENT });
		commit(
			cwd,
			{ [APPROVALS]: approvals([OWNER.email], [entry()]) },
			{ who: { ...OWNER }, message: 'ci: approve\n\nCo-Authored-By: Claude <noreply@anthropic.com>' },
		);
		const { open } = await findTamper({ cwd, base });
		assert.deepEqual(kinds(open), ['approval-change', 'suppression']);
	});

	it('does not let a change add its own author to the owners', async () => {
		const { cwd, base } = start({ 'src/a.ts': 'export const a = 1;\n', [APPROVALS]: approvals([OWNER.email]) });
		commit(cwd, { 'src/a.ts': `${DISABLE}\nexport const a = 1;\n` });
		commit(cwd, { [APPROVALS]: approvals([OWNER.email, STRANGER.email], [entry()]) }, { who: STRANGER });
		const { open } = await findTamper({ cwd, base });
		assert.deepEqual(kinds(open), ['approval-change', 'suppression']);
	});

	it('needs every field of an approval, and the exact file and line', async () => {
		const { cwd, base } = start({ 'src/a.ts': 'export const a = 1;\n', [APPROVALS]: approvals([OWNER.email]) });
		commit(cwd, { 'src/a.ts': `${DISABLE}\nexport const a = 1;\n` });
		commit(cwd, {
			[APPROVALS]: approvals(
				[OWNER.email],
				[entry({ reason: '' }), entry({ file: 'src/b.ts' }), entry({ fingerprint: '// eslint-disable' })],
			),
		});
		const { open } = await findTamper({ cwd, base });
		assert.deepEqual(kinds(open), ['suppression']);
	});

	it('starts at the commit in tools/tamper/since, read from the base once the base has the tool', async () => {
		const { cwd, base } = start({ 'src/a.ts': 'export const a = 1;\n' });
		commit(cwd, { 'src/a.ts': `${DISABLE}\nexport const a = 1;\n` });
		const since = commit(cwd, {});
		commit(cwd, { 'tools/tamper/since': `${since}\n` }, { who: OWNER });
		assert.deepEqual(kinds((await findTamper({ cwd, base })).open), ['protected-file', 'suppression']);
		const withSince = commit(cwd, {});
		assert.deepEqual((await findTamper({ cwd, base: withSince })).open, []);
		commit(cwd, { 'src/b.ts': '// @ts-ignore\n', 'tools/tamper/since': 'HEAD\n' });
		assert.deepEqual(kinds((await findTamper({ cwd, base: withSince })).open), ['protected-file', 'suppression']);
	});

	it('reports a lint rule turned off for some files, a rule removed and a new ignore', async () => {
		const config = (extra) =>
			`module.exports = [\n\t{ rules: { 'no-console': 'error', 'no-debugger': 'error', eqeqeq: ['error', 'always'] } },${extra}\n];\n`;
		const { cwd, base } = start({
			'libs/x/eslint.config.cjs': config(''),
			'libs/x/src/a.js': '',
			'libs/x/src/gen/b.js': '',
			'libs/x/c.mjs': '',
		});
		const weakened = [
			"\t{ files: ['src/gen/**'], rules: { 'no-console': 'warn' } },",
			"\t{ rules: { eqeqeq: ['error', 'smart'] } },",
			"\t{ ignores: ['*.mjs'] },",
		].join('\n');
		commit(cwd, { 'libs/x/eslint.config.cjs': config(`\n${weakened}`).replace("'no-debugger': 'error', ", '') });
		const { open } = await findTamper({ cwd, base });
		assert.deepEqual(open.map((item) => item.fingerprint).sort(), [
			'eqeqeq options changed',
			'no-console error -> warn',
			'no-debugger error -> removed',
			'now ignored: libs/x/*.mjs and 0 more',
		]);
		assert.ok(open.every((item) => item.kind === 'lint-weakened' && item.file === 'libs/x/eslint.config.cjs'));
	});
});
