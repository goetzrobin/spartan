import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { baselineFindings } from '../lib/baselines.mjs';
import { parityFindings } from '../lib/parity.mjs';
import { protectedFindings, removedFindings } from '../lib/removed.mjs';
import { tsconfigFindings } from '../lib/tsconfig.mjs';
import { workflowFindings } from '../lib/workflows.mjs';
import { fixture } from './helpers.mjs';

const prints = (detector, before, after) => {
	const { changes, before: read, after: next } = fixture(before, after);
	return detector(changes, read, next).map((item) => `${item.kind}:${item.fingerprint}`);
};
const json = (value) => JSON.stringify(value, null, '\t');

describe('baselines', () => {
	it('reports a ratchet count raised and a new entry above 0, not one lowered', () => {
		const file = 'tools/ratchet/baseline.json';
		const before = json({ lint: { rule: { brain: 3, helm: 2 } } });
		const after = json({ lint: { rule: { brain: 4, helm: 1, core: 1, next: 0 } } });
		assert.deepEqual(prints(baselineFindings, { [file]: before }, { [file]: after }), [
			'baseline-raised:lint.rule.brain 3 -> 4',
			'baseline-raised:lint.rule.core new -> 1',
		]);
	});

	it('reports a new a11y violation count and a deleted baseline', () => {
		const file = 'tools/ratchet/a11y-baseline.json';
		assert.deepEqual(prints(baselineFindings, { [file]: json({ a: 0 }) }, { [file]: json({ a: 1 }) }), [
			'baseline-raised:a 0 -> 1',
		]);
		assert.deepEqual(prints(baselineFindings, { [file]: json({ a: 0 }) }, {}), ['baseline-raised:file deleted']);
	});

	it('reports allowlist entries added and shared vocabularies weakened', () => {
		const allow = 'tools/ratchet/shadcn-allow.json';
		assert.deepEqual(
			prints(baselineFindings, { [allow]: json({}) }, { [allow]: json({ part: { outOfScope: 'why' } }) }),
			['allowlist-grown:part.outOfScope = "why"'],
		);
		const vocabulary = 'tools/ratchet/shared-vocabulary.json';
		const before = json([
			{ name: 'A', members: ['x', 'y'] },
			{ name: 'B', members: ['z'] },
		]);
		const after = json([
			{ name: 'A', members: ['x'] },
			{ name: 'C', members: ['q'] },
		]);
		assert.deepEqual(prints(baselineFindings, { [vocabulary]: before }, { [vocabulary]: after }), [
			'allowlist-grown:A lost y',
			'allowlist-grown:B removed',
		]);
	});

	it('reports a parity done count that went down, not one that went up', () => {
		const file = 'libs/brain/x/parity/baseline.json';
		assert.deepEqual(prints(baselineFindings, { [file]: json({ done: 5 }) }, { [file]: json({ done: 4 }) }), [
			'parity-baseline-lowered:done 5 -> 4',
		]);
		assert.deepEqual(prints(baselineFindings, { [file]: json({ done: 5 }) }, { [file]: json({ done: 9 }) }), []);
	});
});

describe('parity inventories that move to another library', () => {
	const inventory = (...ids) => ['## Root', ...ids.map((id, at) => `${at + 1}. \`${id}\` **trace ${id}**`)].join('\n');
	const before = {
		'libs/brain/avatar/parity/avatar-traces.md': inventory('av-1', 'av-2'),
		'libs/brain/avatar/parity/baseline.json': json({ done: 2 }),
	};

	it('does not report a baseline that moved with its traces and kept its done count', () => {
		const after = {
			'libs/brain/avatar-next/parity/avatar-traces.md': inventory('av-1', 'av-2', 'av-3'),
			'libs/brain/avatar-next/parity/baseline.json': json({ done: 3 }),
		};
		assert.deepEqual(prints(baselineFindings, before, after), []);
	});

	it('reports a moved baseline whose done count went down, and one whose traces went nowhere', () => {
		const lower = {
			'libs/brain/avatar-next/parity/avatar-traces.md': inventory('av-1', 'av-2'),
			'libs/brain/avatar-next/parity/baseline.json': json({ done: 1 }),
		};
		assert.deepEqual(prints(baselineFindings, before, lower), [
			'parity-baseline-lowered:done 2 -> 1 (moved to libs/brain/avatar-next/parity)',
		]);
		const partial = {
			'libs/brain/avatar-next/parity/avatar-traces.md': inventory('av-1'),
			'libs/brain/avatar-next/parity/baseline.json': json({ done: 9 }),
		};
		assert.deepEqual(prints(baselineFindings, before, partial), ['parity-baseline-lowered:done 2 -> 0']);
	});
});

describe('parity inventories', () => {
	const file = 'libs/brain/x/parity/x-traces.md';
	const inventory = (...items) => ['## Root', ...items].join('\n');

	it('reports a trace removed, moved out of scope, excused in its note, or reworded', () => {
		const before = inventory(
			'1. `x-1` **opens** (browser)',
			'2. `x-2` **closes** (browser)',
			'3. `x-3` **focuses** (model)',
			'4. `x-4` **hovers** (model)',
			'5. `x-5` **scrolls** (model)',
		);
		const after = [
			'## Root',
			'1. `x-2` **closes** (browser; react-only)',
			'2. `x-3` **focuses** (model; deliberate difference)',
			'3. `x-4` **hovers or not** (model)',
			'## Not applicable',
			'1. `x-5` **scrolls** (model)',
		].join('\n');
		assert.deepEqual(prints(parityFindings, { [file]: before }, { [file]: after }), [
			'parity-trace-removed:x-1',
			'parity-trace-excluded:x-2 open -> out',
			'parity-trace-excluded:x-3 note: difference',
			'parity-trace-reworded:x-4 hovers or not',
			'parity-trace-excluded:x-5 open -> out',
		]);
	});

	it('follows a trace to another inventory and accepts new traces', () => {
		const other = 'libs/brain/y/parity/y-traces.md';
		const before = { [file]: inventory('1. `x-1` **opens**'), [other]: inventory() };
		const after = { [file]: inventory(), [other]: inventory('1. `x-1` **opens**', '2. `x-2` **new** (react-only)') };
		assert.deepEqual(prints(parityFindings, before, after), []);
	});
});

describe('tsconfig', () => {
	const file = 'libs/brain/tsconfig.json';
	it('reports strict flags off, lenient flags on, excludes added and includes removed', () => {
		const before = json({
			compilerOptions: { strict: true, noImplicitOverride: true },
			angularCompilerOptions: { strictTemplates: true },
			include: ['src/**/*.ts'],
		});
		const after = `// comment\n${json({
			compilerOptions: { strict: false, skipLibCheck: true },
			angularCompilerOptions: { strictTemplates: true },
			include: [],
			exclude: ['src/lib/popover/**'],
		})}`;
		assert.deepEqual(prints(tsconfigFindings, { [file]: before }, { [file]: after }), [
			'ts-strictness:strict: true -> false',
			'ts-strictness:noImplicitOverride: true -> unset',
			'ts-strictness:skipLibCheck: unset -> true',
			'ts-strictness:exclude src/lib/popover/**',
			'ts-strictness:include src/**/*.ts removed',
		]);
	});
});

describe('workflows', () => {
	const file = '.github/workflows/ci.yml';
	const workflow = (jobs) => ['name: ci', 'on:', '  push: {}', '  pull_request: {}', 'jobs:', ...jobs].join('\n');
	const lint = [
		'  lint:',
		'    runs-on: ubuntu-latest',
		'    steps:',
		'      - uses: actions/checkout@v6',
		'      - name: lint',
		'        run: pnpm lint',
	];
	const test = [
		'  test:',
		'    runs-on: ubuntu-latest',
		'    steps:',
		'      - name: unit',
		'        run: pnpm test',
		'      - name: e2e',
		'        run: pnpm e2e',
	];

	it('reports removed jobs, steps and triggers, and conditions added to existing ones', () => {
		const after = [
			'name: ci',
			'on:',
			'  push: {}',
			'jobs:',
			'  lint:',
			"    if: github.actor != 'bot'",
			'    runs-on: ubuntu-latest',
			'    steps:',
			'      - uses: actions/checkout@v6',
			'      - name: lint',
			'        if: false',
			'        continue-on-error: true',
			'        run: pnpm lint',
		].join('\n');
		assert.deepEqual(prints(workflowFindings, { [file]: workflow([...lint, ...test]) }, { [file]: after }), [
			'ci-weakened:trigger pull_request removed',
			"ci-weakened:job lint: if github.actor != 'bot'",
			'ci-weakened:step "lint" in job lint: if false',
			'ci-weakened:step "lint" in job lint: continue-on-error true',
			'ci-weakened:job test removed',
		]);
	});

	it('accepts new jobs and steps', () => {
		const after = workflow([
			...lint,
			'      - name: tamper',
			'        if: always()',
			'        run: pnpm tamper',
			...test,
		]);
		assert.deepEqual(prints(workflowFindings, { [file]: workflow([...lint, ...test]) }, { [file]: after }), []);
	});
});

describe('stories, examples and test pages', () => {
	it('reports a story export that is gone, not one that moved to another folder', () => {
		const story = "export default { title: 'X' };\nexport const Default = {};\nexport const Contrast = {};";
		const before = { 'apps/ui-stories/stories/x.stories.ts': story };
		const moved = {
			'apps/ui-stories/stories/next/x.stories.ts': "export default { title: 'X' };\nexport const Default = {};",
		};
		assert.deepEqual(prints(removedFindings, before, moved), ['story-removed:x#Contrast']);
	});

	it('reports a deleted docs example and a deleted test page', () => {
		const example = 'apps/app/src/app/pages/(components)/components/(x)/x--contrast.example.ts';
		const page = 'apps/app/src/test-pages/pages/test/x/contrast.page.ts';
		assert.deepEqual(prints(removedFindings, { [example]: 'a', [page]: 'b' }, {}), [
			`example-removed:${example}`,
			`test-page-removed:${page}`,
		]);
	});
});

describe('protected files', () => {
	const run = (before, after, bootstrap = false) => {
		const { changes, after: next } = fixture(before, after);
		return protectedFindings(changes, next, { bootstrap }).map((item) => `${item.kind}:${item.file}`);
	};

	it('reports edits to the tool and CODEOWNERS, but not to the approvals file', () => {
		const before = { 'tools/tamper/tamper.mjs': 'a', '.github/CODEOWNERS': 'x', 'tools/tamper/approvals.json': '{}' };
		const after = { 'tools/tamper/tamper.mjs': 'b', '.github/CODEOWNERS': 'y', 'tools/tamper/approvals.json': '{ }' };
		assert.deepEqual(run(before, after), [
			'protected-file:tools/tamper/tamper.mjs',
			'protected-file:.github/CODEOWNERS',
		]);
		assert.deepEqual(run({}, { 'tools/tamper/tamper.mjs': 'new' }, true), []);
	});

	it('reports rules removed from AGENTS.md, not rules added or moved', () => {
		const before = { 'AGENTS.md': '# Rules\n- Never weaken a check.\n- Keep files short.' };
		const after = { 'AGENTS.md': '# Rules\n- Keep files short.\n- New rule.\n- Never weaken a check.' };
		assert.deepEqual(run(before, after), []);
		assert.deepEqual(run(before, { 'AGENTS.md': '# Rules\n- Keep files short.' }), ['rules-removed:AGENTS.md']);
	});
});
