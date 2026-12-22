import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fenceProblems } from '../../fence/fence-message.mjs';
import {
	checkLegacy,
	checkSkipped,
	collectTags,
	discoverComponents,
	drift,
	isRewriteTest,
	layerOf,
	libraryOf,
	load,
	MESSAGES,
	ParityError,
	parseIdSources,
	parseTraces,
	readMigrations,
	readRoadmap,
	renderMap,
	runMap,
	score,
	scoreAll,
	summarize,
	unprovenReport,
	unprovenWarning,
} from '../parity.mjs';

/** The <what> sentence of each fence message, after checking that each is one. */
function whats(messages) {
	for (const message of messages) assert.deepEqual(fenceProblems(message), [], message);
	return messages.map((message) => message.slice(0, message.indexOf('. ')));
}

const markdown = [
	'## PopoverRoot.test.tsx',
	'### focus management',
	'1. `root-1` **opens on click** (model + browser)',
	'2. `root-2` **closes on Escape** (model)',
	'3. `root-3` **a nested menu stays open** (tree + browser; waits for the menu rewrite)',
	'## Siblings and nesting (tree)',
	'4. `ngp-4` **opening a nested popover keeps the outer one open**',
	'## Not applicable',
	'5. `root-5` **React strict mode renders twice** (react-only)',
].join('\n');

describe('parity scoreboard', () => {
	it('reads ids, layers, areas and what is out of scope', () => {
		const traces = parseTraces(markdown);
		assert.deepEqual(
			traces.map((trace) => [trace.id, trace.layers.join('+'), trace.status]),
			[
				['root-1', 'model+browser', 'open'],
				['root-2', 'model', 'open'],
				['root-3', 'tree+browser', 'waits'],
				['ngp-4', 'tree', 'open'],
				['root-5', 'model', 'out'],
			],
		);
		assert.throws(() => parseTraces('1. `root-1` **opens** (model) 2. `root-2` **closes** (model)'), /1 trace items/);
		assert.equal(traces[0]?.area, 'PopoverRoot.test.tsx › focus management');
	});

	it('takes the layer of a test from where its file lives', () => {
		assert.equal(layerOf('libs/brain/popover-next/src/lib/model/x.spec.ts'), 'model');
		assert.equal(layerOf('libs/brain/popover-next/src/lib/overlay-tree/x.spec.ts'), 'tree');
		assert.equal(layerOf('apps/ui-e2e/src/popover-next/x.spec.ts'), 'browser');
		assert.equal(layerOf('libs/brain/popover-next/src/lib/x.server.spec.ts'), 'server');
	});

	it('counts a trace as done only when every layer it needs has a test', () => {
		const files = {
			'lib/model/a.spec.ts': "it('opens [root-1, root-2]')",
			'apps/ui-e2e/src/popover-next/b.spec.ts': "test('nested [ngp-4]')",
		};
		const tags = collectTags(Object.keys(files), (file) => files[file]);
		const results = score(parseTraces(markdown), tags);
		assert.deepEqual(
			results.map((result) => [result.id, result.result]),
			[
				['root-1', 'partial'],
				['root-2', 'done'],
				['root-3', 'waits'],
				['ngp-4', 'partial'],
				['root-5', 'out'],
			],
		);
		assert.deepEqual(summarize(results).total, { done: 1, partial: 2, open: 0, waits: 1 });
	});

	it('fails on a tag that names no trace, so tags cannot go stale', () => {
		const tags = collectTags(['a.spec.ts'], () => "it('x [root-99]')");
		assert.throws(() => score(parseTraces(markdown), tags), /the test tags root-99, which the inventory does not have/);
	});

	const hoverCard = [
		'- Base UI `packages/react/src/preview-card`, commit c89b313. Ids `pc-<n>`.',
		'- ng-primitives `packages/ng-primitives/preview-card`. Ids `ngpc-<n>`.',
		'## PreviewCardRoot.test.tsx',
		'1. `pc-1` **opens on hover** (browser; covered)',
		'2. `pc-2` **keeps the payload** (browser; gap)',
		'3. `pc-3` **is focus when opened by focus** (browser; missing feature)',
		'4. `pc-4` **closes on Escape** (model; shared root-2)',
		'5. `pc-5` **opens on click** (model + browser; shared popover:root-1)',
		'6. `pc-6` **writes top and left** (browser; not applicable)',
		'## preview-card-primitive.test.ts',
		'7. `ngpc-1` **opens after the delay** (browser; covered)',
		'8. `ngpc-2` **stays open in the corridor** (browser; gap)',
		'## Not applicable',
		'9. `pc-7` **describeConformance** (react-only: ref type)',
	].join('\n');

	const inventories = (hoverCardFiles, popoverFiles) => ({
		popover: {
			traces: parseTraces(markdown),
			tags: collectTags(Object.keys(popoverFiles), (file) => popoverFiles[file]),
		},
		'hover-card': {
			traces: parseTraces(hoverCard),
			tags: collectTags(Object.keys(hoverCardFiles), (file) => hoverCardFiles[file]),
		},
	});

	it('reads covered, gap, missing feature, shared and not applicable from the note', () => {
		assert.deepEqual(
			parseTraces(hoverCard).map((trace) => [
				trace.id,
				trace.status,
				trace.declared ?? (trace.shared ? `${trace.shared.component ?? ''}:${trace.shared.id}` : ''),
			]),
			[
				['pc-1', 'open', 'covered'],
				['pc-2', 'open', 'gap'],
				['pc-3', 'open', 'missing'],
				['pc-4', 'shared', ':root-2'],
				['pc-5', 'shared', 'popover:root-1'],
				['pc-6', 'out', ''],
				['ngpc-1', 'open', 'covered'],
				['ngpc-2', 'open', 'gap'],
				['pc-7', 'out', ''],
			],
		);
	});

	it('counts a shared trace as done only when the trace it points to is done in its own component', () => {
		const results = scoreAll(
			inventories(
				{ 'libs/brain/hover-card-next/src/a.spec.ts': "it('opens [pc-1, ngpc-1]')" },
				{ 'lib/model/a.spec.ts': "it('x [root-1, root-2]')" },
			),
		);
		assert.deepEqual(
			results['hover-card'].map((result) => [result.id, result.result]),
			[
				['pc-1', 'done'],
				['pc-2', 'open'],
				['pc-3', 'open'],
				['pc-4', 'done'],
				['pc-5', 'open'],
				['pc-6', 'out'],
				['ngpc-1', 'done'],
				['ngpc-2', 'open'],
				['pc-7', 'out'],
			],
		);
		assert.equal(results.popover.find((result) => result.id === 'root-1')?.result, 'partial');
		assert.equal(score(parseTraces(hoverCard), []).find((result) => result.id === 'pc-4')?.result, 'open');
	});

	it('fails on a shared trace that points to an id no inventory has', () => {
		const broken = { 'hover-card': { traces: parseTraces('1. `pc-1` **x** (model; shared root-99)'), tags: [] } };
		assert.throws(() => scoreAll(broken), /hover-card:pc-1 points to root-99, which no other inventory has/);
		const qualified = { tooltip: { traces: parseTraces('1. `tt-1` **x** (model; shared menu:root-1)'), tags: [] } };
		assert.throws(() => scoreAll(qualified), /tooltip:tt-1 points to menu:root-1, which does not exist/);
	});

	it('lists every broken pointer at once, each as a fence message', () => {
		const broken = {
			'hover-card': { traces: parseTraces('1. `pc-1` **x** (model; shared root-98)'), tags: [] },
			tooltip: { traces: parseTraces('1. `tt-1` **x** (model; shared menu:root-1)'), tags: [] },
		};
		assert.throws(
			() => scoreAll(broken),
			(error) => {
				assert.ok(error instanceof ParityError);
				assert.deepEqual(whats(error.problems), [
					'hover-card:pc-1 points to root-98, which no other inventory has',
					'tooltip:tt-1 points to menu:root-1, which does not exist',
				]);
				return true;
			},
		);
	});

	it('loads every inventory before it fails, and names the problems of each', () => {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-'));
		try {
			for (const name of ['alpha', 'beta']) {
				mkdirSync(path.join(root, `libs/brain/${name}/parity`), { recursive: true });
				mkdirSync(path.join(root, `libs/brain/${name}/src`), { recursive: true });
				writeFileSync(path.join(root, `libs/brain/${name}/parity/${name}-traces.md`), '1. `a-1` **x** (model)\n');
				writeFileSync(path.join(root, `libs/brain/${name}/src/x.spec.ts`), "it('x [a-9]')");
			}
			assert.throws(
				() => load(root),
				(error) => {
					assert.ok(error instanceof ParityError);
					assert.equal(error.problems.length, 2);
					assert.match(error.problems[0], /^alpha: libs\/brain\/alpha\/src\/x\.spec\.ts: the test tags a-9/);
					assert.match(error.problems[1], /^beta: libs\/brain\/beta\/src\/x\.spec\.ts: the test tags a-9/);
					whats(error.problems);
					return true;
				},
			);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('prints its refusals as fence messages', () => {
		for (const message of [
			MESSAGES.baseline('popover', 'libs/brain/popover-next/parity/baseline.json', 5, 4),
			MESSAGES.baseline('popover', 'libs/brain/popover-next/parity/baseline.json', 5, 6),
			MESSAGES.roadmap('is not a JSON list'),
			MESSAGES.roadmap('has no `primitive` or no `state` text in row 3'),
			MESSAGES.unknownComponent('nope', ['popover', 'tooltip']),
		]) {
			assert.deepEqual(fenceProblems(message), [], message);
		}
	});

	it('leaves two shared traces that point at each other open', () => {
		const loop = {
			a: { traces: parseTraces('1. `a-1` **x** (model; shared b-1)'), tags: [] },
			b: { traces: parseTraces('1. `b-1` **x** (model; shared a-1)'), tags: [] },
		};
		assert.equal(scoreAll(loop).a[0]?.result, 'open');
	});

	it('splits the score by upstream library from the id prefixes the file declares', () => {
		const prefixes = parseIdSources(hoverCard);
		assert.deepEqual(prefixes, { pc: 'Base UI', ngpc: 'ng-primitives' });
		assert.equal(libraryOf('pc-12', prefixes), 'Base UI');
		assert.equal(libraryOf('ngpc-3', prefixes), 'ng-primitives');
		assert.equal(libraryOf('ngp-48'), 'ng-primitives');
		assert.equal(libraryOf('ng-6', prefixes), 'own');
		assert.equal(libraryOf('conformance-2-3', { conformance: 'Base UI' }), 'Base UI');
		assert.deepEqual(
			parseIdSources('- Base UI: ids `root-<n>`, `detached-conformance-<n>`.\n- ng-primitives: ids `ngp-<n>`.'),
			{ root: 'Base UI', 'detached-conformance': 'Base UI', ngp: 'ng-primitives' },
		);
		const results = scoreAll(inventories({ 'libs/brain/hover-card-next/src/a.spec.ts': "it('opens [pc-1]')" }, {}));
		assert.deepEqual(summarize(results['hover-card'], prefixes).libraries, {
			'Base UI': { done: 1, total: 5, open: 4, waits: 0, breaking: 0 },
			'ng-primitives': { done: 0, total: 2, open: 2, waits: 0, breaking: 0 },
		});
		assert.deepEqual(summarize(results.popover).libraries, {
			own: { done: 0, total: 2, open: 2, waits: 1, breaking: 0 },
			'ng-primitives': { done: 0, total: 1, open: 1, waits: 0, breaking: 0 },
		});
	});

	it('scores the third-party library shadcn uses in its own column', () => {
		const prefixes = parseIdSources(
			'- shadcn third-party lib react-resizable-panels 4.5.8: ids `rrp-<n>`, `rrp-api-<n>`.',
		);
		assert.deepEqual(prefixes, { rrp: 'shadcn third-party lib', 'rrp-api': 'shadcn third-party lib' });
		const traces = parseTraces(
			'1. `rrp-1` **drags** (browser)\n2. `rrp-api-1` **orientation** (browser)\n3. `rsz-1` **own** (browser)',
		);
		const results = scoreAll({ resizable: { traces, tags: [{ id: 'rrp-1', layer: 'browser', file: 'a.spec.ts' }] } });
		const summary = summarize(results.resizable, prefixes);
		assert.deepEqual(summary.libraries['shadcn third-party lib'], {
			done: 1,
			total: 2,
			open: 1,
			waits: 0,
			breaking: 0,
		});
		const map = renderMap(
			[
				{ primitive: 'Resizable', state: 'rewrite', inventory: 'resizable', thirdParty: 'react-resizable-panels' },
				{ primitive: 'Drawer', state: 'not started', thirdParty: 'vaul' },
			],
			{ resizable: summary },
		);
		assert.match(map, /\| react-resizable-panels: 1\/2 \(50%\), 1 open +\|/);
		assert.match(map, /\| vaul +\|/);
	});

	it('reports notes that no longer match the tests', () => {
		const results = scoreAll(
			inventories({ 'libs/brain/hover-card-next/src/a.spec.ts': "it('opens [pc-2, pc-3]')" }, {}),
		);
		assert.deepEqual(whats(drift(results['hover-card'])), [
			'pc-1 says covered, but its tagged tests leave it open',
			'pc-2 says gap, but a tagged test covers it',
			'pc-3 says missing feature, but a tagged test covers it',
			'ngpc-1 says covered, but its tagged tests leave it open',
		]);
	});

	it('adds the test directories listed in parity/specs.json', () => {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-'));
		try {
			const parity = path.join(root, 'libs/brain/menu-next/parity');
			mkdirSync(parity, { recursive: true });
			writeFileSync(path.join(parity, 'menu-traces.md'), '');
			writeFileSync(path.join(parity, 'specs.json'), '["apps/ui-e2e/src/dropdown-menu-next"]');
			assert.deepEqual(discoverComponents(root).menu.specs, [
				'libs/brain/menu-next/src',
				'libs/helm/menu-next/src',
				'apps/ui-e2e/src/menu-next',
				'apps/ui-e2e/src/dropdown-menu-next',
			]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('finds an inventory by its traces file and ignores a primitive that has none', () => {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-'));
		try {
			mkdirSync(path.join(root, 'libs/brain/tooltip-next/parity'), { recursive: true });
			mkdirSync(path.join(root, 'libs/brain/dialog-next/src'), { recursive: true });
			writeFileSync(path.join(root, 'libs/brain/tooltip-next/parity/tooltip-traces.md'), '');
			assert.deepEqual(discoverComponents(root), {
				tooltip: {
					traces: 'libs/brain/tooltip-next/parity/tooltip-traces.md',
					baseline: 'libs/brain/tooltip-next/parity/baseline.json',
					specs: ['libs/brain/tooltip-next/src', 'libs/helm/tooltip-next/src', 'apps/ui-e2e/src/tooltip-next'],
				},
			});
			assert.deepEqual(discoverComponents(path.join(root, 'nowhere')), {});
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('writes one map row per roadmap entry, with unknown where no inventory exists', () => {
		const prefixes = parseIdSources(hoverCard);
		const results = scoreAll(inventories({ 'libs/brain/hover-card-next/src/a.spec.ts': "it('opens [pc-1]')" }, {}));
		const map = renderMap(
			[
				{ step: 1, primitive: 'Popover', state: 'done', inventory: 'popover' },
				{ step: 2, primitive: 'Hover card', state: 'on the engine', inventory: 'hover-card', notes: 'thin' },
				{ step: 2, primitive: 'Tooltip', state: 'on the engine', inventory: 'tooltip' },
				{ primitive: 'Drawer', state: 'not started', thirdParty: 'vaul' },
				{ primitive: 'Menubar', state: 'not started', notApplicable: ['ng-primitives'] },
				{ primitive: 'Toast', state: 'not started', inventory: 'popover', notApplicable: ['1.x', 'own'] },
				{ primitive: 'Preview card', state: 'not started', inventory: 'hover-card', unbuilt: true },
			],
			{ popover: summarize(results.popover), 'hover-card': summarize(results['hover-card'], prefixes) },
		);
		assert.match(map, /Generated by `pnpm parity --map`/);
		const cells = map
			.split('\n')
			.filter((line) => line.startsWith('|'))
			.map((line) =>
				line
					.split('|')
					.slice(1, -1)
					.map((cell) => cell.trim()),
			);
		assert.deepEqual(cells[0], [
			'Step',
			'Primitive',
			'State',
			'Base UI',
			'ng-primitives',
			'1.x',
			'shadcn third-party lib',
			'Notes',
		]);
		assert.deepEqual(cells.slice(2), [
			[
				'1',
				'Popover',
				'done',
				'none listed',
				'0/1 (0%), 1 open',
				'unknown',
				'-',
				'own traces: 0/2 (0%), 2 open, 1 react-only; 1 wait for another rewrite',
			],
			[
				'2',
				'Hover card',
				'on the engine',
				'1/5 (20%), 4 open, 1 react-only, 1 not applicable',
				'0/2 (0%), 2 open',
				'unknown',
				'-',
				'thin',
			],
			['2', 'Tooltip', 'on the engine', 'unknown', 'unknown', 'unknown', '-', 'no inventory yet'],
			['-', 'Drawer', 'not started', 'unknown', 'unknown', 'unknown', 'vaul', '-'],
			['-', 'Menubar', 'not started', 'unknown', 'not applicable', 'unknown', '-', '-'],
			[
				'-',
				'Toast',
				'not started',
				'none listed',
				'0/1 (0%), 1 open',
				'not applicable',
				'-',
				'1 wait for another rewrite',
			],
			[
				'-',
				'Preview card',
				'not started',
				'0/5 (0%), 5 open, 1 react-only, 1 not applicable',
				'0/2 (0%), 2 open',
				'unknown',
				'-',
				'-',
			],
		]);
		const widths = new Set(
			map
				.split('\n')
				.filter((line) => line.startsWith('|'))
				.map((line) => line.length),
		);
		assert.equal(widths.size, 1);
	});
});

describe('1.x traces', () => {
	const legacy = [
		'- 1.x tests of the popover, commit abc1234. Ids `old-pop-<n>`.',
		'## 1.x',
		'### libs/helm/popover/src/lib/hlm-popover.spec.ts',
		'1. `old-pop-1` **closes on Escape** (browser)',
		'2. `old-pop-2` **renders the hlm-popover element** (browser; breaking popover-1x:root-element)',
		'3. `old-pop-3` **keeps the \\*star\\* title** (browser)',
	].join('\n');

	const setup = (spec) => {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-1x-'));
		const migrations = path.join(root, 'libs/cli/src/generators/healthcheck/migrations');
		mkdirSync(migrations, { recursive: true });
		writeFileSync(path.join(migrations, 'popover-1x.json'), JSON.stringify({ rows: [{ id: 'root-element' }] }));
		if (spec !== undefined) {
			const file = path.join(root, 'libs/helm/popover/src/lib/hlm-popover.spec.ts');
			mkdirSync(path.dirname(file), { recursive: true });
			writeFileSync(file, spec);
		}
		return root;
	};

	it('counts a breaking change with a migration row as done and scores 1.x as its own library', () => {
		const prefixes = parseIdSources(legacy);
		assert.deepEqual(prefixes, { 'old-pop': '1.x' });
		const results = score(parseTraces(legacy), [{ id: 'old-pop-1', file: 'x.spec.ts', layer: 'browser' }]);
		assert.deepEqual(
			results.map((result) => [result.id, result.result]),
			[
				['old-pop-1', 'done'],
				['old-pop-2', 'done'],
				['old-pop-3', 'open'],
			],
		);
		assert.deepEqual(summarize(results, prefixes).libraries, {
			'1.x': { done: 2, total: 3, open: 1, waits: 0, breaking: 1 },
		});
	});

	it('fails when a 1.x spec file is deleted while one of its traces is open', () => {
		const root = setup(undefined);
		try {
			const prefixes = parseIdSources(legacy);
			const results = score(parseTraces(legacy), []);
			assert.deepEqual(whats(checkLegacy(results, prefixes, readMigrations(root), root).errors), [
				'libs/helm/popover/src/lib/hlm-popover.spec.ts was deleted, but its 1.x trace old-pop-1 is open',
				'libs/helm/popover/src/lib/hlm-popover.spec.ts was deleted, but its 1.x trace old-pop-3 is open',
			]);
			const covered = score(parseTraces(legacy), [
				{ id: 'old-pop-1', file: 'x.spec.ts', layer: 'browser' },
				{ id: 'old-pop-3', file: 'x.spec.ts', layer: 'browser' },
			]);
			assert.deepEqual(checkLegacy(covered, prefixes, readMigrations(root), root).errors, []);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('fails on a breaking note without a migration row or outside 1.x, and warns on a renamed 1.x test', () => {
		const root = setup("it('closes on Escape', () => {});\nit('keeps the *star* title', () => {});");
		try {
			const markdown =
				legacy.replace('popover-1x:root-element', 'popover-1x:gone') +
				'\n4. `ng-1` **own** (browser; breaking popover-1x:root-element)';
			const prefixes = parseIdSources(markdown);
			const { errors, warnings } = checkLegacy(score(parseTraces(markdown), []), prefixes, readMigrations(root), root);
			assert.deepEqual(whats(errors), [
				'old-pop-2 says breaking popover-1x:gone, which no migration row has',
				'ng-1 says breaking, but it is neither a 1.x nor an ng-primitives trace',
			]);
			assert.deepEqual(whats(warnings), [
				'old-pop-2: libs/helm/popover/src/lib/hlm-popover.spec.ts no longer has a test titled "renders the hlm-popover element"',
			]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('lets a breaking note with a migration row close an ng-primitives trace, and no Base UI trace', () => {
		const root = setup(undefined);
		try {
			const markdown = [
				'- Base UI: ids `otp-<n>`.',
				'- ng-primitives: ids `ng-otp-<n>`.',
				'## input-otp.spec.ts',
				'1. `ng-otp-2` **pastes into every slot** (browser; breaking popover-1x:root-element)',
				'2. `ng-otp-9` **keeps the caret** (browser; breaking popover-1x:gone)',
				'3. `otp-1` **fills the slots** (browser; breaking popover-1x:root-element)',
			].join('\n');
			const prefixes = parseIdSources(markdown);
			const results = score(parseTraces(markdown), [], () => false, prefixes);
			assert.deepEqual(
				results.map((result) => [result.id, result.result]),
				[
					['ng-otp-2', 'done'],
					['ng-otp-9', 'done'],
					['otp-1', 'done'],
				],
			);
			assert.deepEqual(whats(checkLegacy(results, prefixes, readMigrations(root), root).errors), [
				'ng-otp-9 says breaking popover-1x:gone, which no migration row has',
				'otp-1 says breaking, but it is neither a 1.x nor an ng-primitives trace',
			]);
			assert.deepEqual(summarize(results, prefixes).libraries['ng-primitives'], {
				done: 2,
				total: 2,
				open: 0,
				waits: 0,
				breaking: 2,
			});
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

describe('credit only from tests of the rewrite', () => {
	const tag = (id, file, layer = 'browser') => ({ id, file, layer });
	const popoverNext = 'libs/brain/popover-next/src/lib/a.spec.ts';
	const popoverOld = 'libs/helm/popover/src/lib/hlm-popover.spec.ts';

	it('tells a test of a rewrite from a 1.x test by where its file lives', () => {
		for (const file of [
			popoverNext,
			'libs/helm/dropdown-menu-next/src/lib/hlm-dropdown-menu.spec.ts',
			'apps/ui-e2e/src/tooltip-next/tooltip-next.spec.ts',
			'libs/brain/core/src/time/brn-time.spec.ts',
			'/repo/libs/brain/popover-next/src/lib/model/x.spec.ts',
		]) {
			assert.equal(isRewriteTest(file), true, file);
		}
		for (const file of [
			popoverOld,
			'libs/brain/select/src/lib/brn-select.spec.ts',
			'apps/ui-e2e/src/select/select.spec.ts',
			'libs/helm/pagination/src/lib/next/hlm-pagination-next.spec.ts',
			'libs/brain/input-otp-next.spec.ts',
		]) {
			assert.equal(isRewriteTest(file), false, file);
		}
	});

	it('does not count a 1.x test that carries a Base UI or ng-primitives id', () => {
		const markdown = [
			'- Base UI: ids `root-<n>`.',
			'- ng-primitives: ids `ngp-<n>`.',
			'- 1.x tests of the popover. Ids `old-pop-<n>`.',
			'1. `root-1` **opens** (browser)',
			'2. `ngp-1` **closes** (browser)',
			'3. `ng-1` **our own** (browser)',
			'4. `root-2` **in both** (browser)',
		].join('\n');
		const prefixes = parseIdSources(markdown);
		const tags = [tag('root-1', popoverOld), tag('ngp-1', popoverOld), tag('ng-1', popoverOld)];
		tags.push(tag('root-2', popoverOld), tag('root-2', popoverNext));
		const results = score(parseTraces(markdown), tags, () => false, prefixes);
		assert.deepEqual(
			results.map((result) => [result.id, result.result, result.covered.join('+')]),
			[
				['root-1', 'open', ''],
				['ngp-1', 'open', ''],
				['ng-1', 'done', 'browser'],
				['root-2', 'done', 'browser'],
			],
		);
		const rewritten = [tag('root-1', popoverNext), tag('ngp-1', 'apps/ui-e2e/src/popover-next/a.spec.ts')];
		assert.deepEqual(
			score(parseTraces(markdown), rewritten, () => false, prefixes).map((result) => result.result),
			['done', 'done', 'open', 'open'],
		);
	});

	const popover = [
		'- Base UI: ids `root-<n>`.',
		'- ng-primitives: ids `ngp-<n>`.',
		'- 1.x tests of the popover. Ids `old-pop-<n>`.',
		'1. `root-1` **covered by the popover rewrite** (browser)',
		'2. `old-pop-1` **a 1.x test the rewrite covers** (browser)',
		'3. `ngp-1` **closed by a breaking change** (browser; breaking popover-1x:root-element)',
		'4. `ng-1` **our own, shared on** (browser; shared tooltip:tt-1)',
		'5. `root-2` **covered only by a 1.x test** (browser)',
		'6. `ng-2` **our own, covered by the rewrite** (browser)',
		'7. `ng-3` **our own, covered only by a 1.x test** (browser)',
	].join('\n');
	const tooltip = ['- Base UI: ids `tt-<n>`.', '1. `tt-1` **covered by the tooltip rewrite** (browser)'].join('\n');
	const menu = (note) =>
		[
			'- Base UI: ids `menu-<n>`.',
			'- 1.x tests of the menu. Ids `old-menu-<n>`.',
			`1. \`menu-1\` **x** (browser; ${note})`,
		].join('\n');
	const all = (menuNote, menuTraces = menu(menuNote)) => ({
		popover: {
			traces: parseTraces(popover),
			prefixes: parseIdSources(popover),
			tags: [
				tag('root-1', popoverNext),
				tag('old-pop-1', popoverNext),
				tag('root-2', popoverOld),
				tag('ng-2', popoverNext),
				tag('ng-3', popoverOld),
			],
		},
		tooltip: {
			traces: parseTraces(tooltip),
			prefixes: parseIdSources(tooltip),
			tags: [tag('tt-1', 'apps/ui-e2e/src/tooltip-next/a.spec.ts')],
		},
		menu: { traces: parseTraces(menuTraces), prefixes: parseIdSources(menuTraces), tags: [] },
	});
	const menuResult = (note) => scoreAll(all(note)).menu[0].result;

	it('counts a Base UI trace through a pointer when the other component covers the id with its own test', () => {
		assert.equal(menuResult('shared popover:root-1'), 'done');
		assert.equal(menuResult('shared popover:ng-2'), 'done');
		assert.equal(menuResult('shared tt-1'), 'done');
	});

	it('does not count a Base UI trace through a pointer to a 1.x trace', () => {
		assert.equal(scoreAll(all('')).popover[1].result, 'done');
		assert.equal(menuResult('shared popover:old-pop-1'), 'open');
	});

	it('does not count a Base UI trace through a pointer the other component closes by a note or a pointer', () => {
		const results = scoreAll(all(''));
		assert.equal(results.popover[2].result, 'done');
		assert.equal(results.popover[3].result, 'done');
		assert.equal(menuResult('shared popover:ngp-1'), 'open');
		assert.equal(menuResult('shared popover:ng-1'), 'open');
	});

	it('does not count a Base UI trace through a pointer to an id only a 1.x test carries', () => {
		assert.equal(menuResult('shared popover:root-2'), 'open');
		assert.equal(scoreAll(all('')).popover[6].result, 'done');
		assert.equal(menuResult('shared popover:ng-3'), 'open');
	});

	it('still lets a trace of our own or of 1.x follow a pointer as before', () => {
		const own = [
			'- 1.x tests of the menu. Ids `old-menu-<n>`.',
			'1. `old-menu-1` **x** (browser; shared popover:old-pop-1)',
		];
		own.push('2. `ng-9` **y** (browser; shared popover:ng-1)');
		assert.deepEqual(
			scoreAll(all('', own.join('\n'))).menu.map((result) => result.result),
			['done', 'done'],
		);
	});
});

describe('skipped upstream', () => {
	const skipped = [
		'- Base UI `packages/react/src/menu`, commit 37df60d. Ids `menu-<n>`.',
		'- ng-primitives: ids `ngmenu-<n>`.',
		'## popupFocusConformanceTests',
		'1. `menu-1` **focuses the first element** (browser; skipped upstream: packages/react/test/PopupFocus.test.tsx:119, not registered)',
		'2. `menu-2` **traps focus** (browser; gap)',
		'3. `ngmenu-1` **opens** (browser; skipped upstream: packages/ng-primitives/menu/src/menu.spec.ts:12)',
		'4. `menu-3` **closes** (browser)',
	].join('\n');

	it('reads the upstream file and line of the skip, in the case it is written', () => {
		assert.deepEqual(
			parseTraces(skipped).map((trace) => [trace.id, trace.status, trace.skipped]),
			[
				['menu-1', 'skipped', { file: 'packages/react/test/PopupFocus.test.tsx', line: 119 }],
				['menu-2', 'open', undefined],
				['ngmenu-1', 'skipped', { file: 'packages/ng-primitives/menu/src/menu.spec.ts', line: 12 }],
				['menu-3', 'open', undefined],
			],
		);
	});

	it('fails on a skipped upstream note that names no file and line', () => {
		for (const note of [
			'skipped upstream',
			'skipped upstream: it.skip',
			'skipped upstream: MenuRoot.test.tsx:12',
			'skipped upstream: packages/react/test/x.test.tsx',
			'skipped upstream: packages/react/test/x.test.tsx:0',
			'skipped upstream: packages/react/test/x.md:3',
			'skipped upstream: libs/brain/menu-next/src/x.spec.ts:3',
			'skipped upstream: packages/../x.ts:3',
			'skipped upstream: packages/react/test/x.test.tsx:1.5',
		]) {
			assert.throws(
				() => parseTraces(`1. \`menu-9\` **x** (browser; ${note})`),
				(error) => {
					assert.ok(error instanceof ParityError);
					assert.deepEqual(whats(error.problems), ['menu-9 says skipped upstream without naming where']);
					return true;
				},
				note,
			);
		}
	});

	it('takes a trace out of the total and the done count, and counts it in its own column', () => {
		const tags = [{ id: 'menu-1', layer: 'browser', file: 'libs/brain/menu-next/src/a.spec.ts' }];
		const prefixes = parseIdSources(skipped);
		const results = score(parseTraces(skipped), tags, () => false, prefixes);
		assert.deepEqual(
			results.map((result) => [result.id, result.result]),
			[
				['menu-1', 'skipped'],
				['menu-2', 'open'],
				['ngmenu-1', 'skipped'],
				['menu-3', 'open'],
			],
		);
		const summary = summarize(results, prefixes);
		assert.deepEqual(summary.total, { done: 0, partial: 0, open: 2, waits: 0, skipped: 2 });
		assert.deepEqual(summary.libraries, {
			'Base UI': { done: 0, total: 2, open: 2, waits: 0, breaking: 0, skipped: 1 },
			'ng-primitives': { done: 0, total: 0, open: 0, waits: 0, breaking: 0, skipped: 1 },
		});
		const map = renderMap([{ primitive: 'Menu', state: 'rewrite', inventory: 'menu' }], { menu: summary });
		assert.match(map, /\| 0\/2 \(0%\), 2 open, 1 skipped upstream +\| none listed, 1 skipped upstream +\|/);
		assert.match(map, /skipped upstream" counts the tests the upstream library itself never runs/);
	});

	it('warns when a test tags a trace that is skipped upstream', () => {
		const tags = [{ id: 'menu-1', layer: 'browser', file: 'libs/brain/menu-next/src/a.spec.ts' }];
		const results = score(parseTraces(skipped), tags, () => false, parseIdSources(skipped));
		assert.deepEqual(whats(drift(results)), ['menu-1 says skipped upstream, but a test carries its tag']);
		assert.deepEqual(drift(score(parseTraces(skipped), [], () => false, parseIdSources(skipped))), []);
	});

	it('does not let a shared trace count through a trace that is skipped upstream', () => {
		const results = scoreAll({
			menu: { traces: parseTraces(skipped), tags: [], prefixes: parseIdSources(skipped) },
			popover: { traces: parseTraces('1. `ng-1` **x** (browser; shared menu:menu-1)'), tags: [] },
		});
		assert.equal(results.popover[0].result, 'open');
	});

	it('allows skipped upstream only on a trace of an upstream library', () => {
		const markdown = [
			'- 1.x tests of the menu. Ids `old-menu-<n>`.',
			'- ng-primitives: ids `ngmenu-<n>`.',
			'- shadcn third-party lib react-day-picker, commit 968b28e. Ids `rdp-<n>`.',
			'1. `old-menu-1` **x** (browser; skipped upstream: packages/menu/src/menu.spec.ts:4)',
			'2. `own-1` **y** (browser; skipped upstream: packages/menu/src/menu.spec.ts:5)',
			'3. `ngmenu-1` **z** (browser; skipped upstream: packages/ng-primitives/menu/src/menu.spec.ts:6)',
			'4. `rdp-1` **todo** (browser; skipped upstream: packages/ethiopic/src/lib/endOfWeek.test.ts:1)',
		].join('\n');
		const results = score(parseTraces(markdown), []);
		assert.deepEqual(whats(checkSkipped(results, parseIdSources(markdown))), [
			'old-menu-1 says skipped upstream, but it is not a trace of an upstream library',
			'own-1 says skipped upstream, but it is not a trace of an upstream library',
		]);
	});

	it('fails the whole run on a skipped upstream note without evidence', () => {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-'));
		try {
			mkdirSync(path.join(root, 'libs/brain/menu-next/parity'), { recursive: true });
			writeFileSync(
				path.join(root, 'libs/brain/menu-next/parity/menu-traces.md'),
				'1. `menu-1` **x** (browser; skipped upstream)\n',
			);
			assert.throws(() => load(root), /menu-traces\.md: menu-1 says skipped upstream without naming where/);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('keeps react-only and not applicable as they were, even next to a skipped upstream note', () => {
		const traces = parseTraces(
			[
				'1. `menu-1` **x** (browser; react-only: MenuRoot.test.tsx:4, skipped upstream)',
				'2. `menu-2` **y** (browser; not applicable; skipped upstream)',
				'## Not applicable',
				'3. `menu-3` **z** (browser; skipped upstream)',
			].join('\n'),
		);
		assert.deepEqual(
			traces.map((trace) => trace.status),
			['out', 'out', 'out'],
		);
	});
});

describe('react-only and not applicable stay visible', () => {
	const markdown = [
		'- Base UI `packages/react/src/menu`, commit 37df60d. Ids `menu-<n>`.',
		'## MenuRoot.test.tsx',
		'1. `menu-1` **strict mode** (browser; react-only: MenuRoot.test.tsx:4792, a store field)',
		'2. `menu-2` **render prop** (browser; react-only: ref type)',
		'3. `menu-3` **writes top and left** (browser; not applicable)',
		'4. `menu-4` **opens** (browser)',
		'## Not applicable',
		'5. `menu-5` **describeConformance** (browser; react-only: packages/react/test/describeConformance.tsx:12)',
		'6. `menu-6` **a prop we do not have** (browser)',
	].join('\n');

	it('reads why a trace is out and whether its note names a file and line', () => {
		assert.deepEqual(
			parseTraces(markdown).map((trace) => [trace.id, trace.status, trace.out, trace.evidence]),
			[
				['menu-1', 'out', 'react-only', true],
				['menu-2', 'out', 'react-only', false],
				['menu-3', 'out', 'not applicable', false],
				['menu-4', 'open', undefined, undefined],
				['menu-5', 'out', 'react-only', true],
				['menu-6', 'out', 'not applicable', false],
			],
		);
	});

	it('counts them per library and area without changing the total or the done count', () => {
		const prefixes = parseIdSources(markdown);
		const summary = summarize(
			score(parseTraces(markdown), [], () => false, prefixes),
			prefixes,
		);
		assert.deepEqual(summary.total, { done: 0, partial: 0, open: 1, waits: 0 });
		assert.deepEqual(summary.libraries, { 'Base UI': { done: 0, total: 1, open: 1, waits: 0, breaking: 0 } });
		assert.deepEqual(summary.out.libraries, { 'Base UI': { 'react-only': 3, 'not applicable': 2 } });
		assert.deepEqual(Object.fromEntries(summary.out.areas), {
			'MenuRoot.test.tsx': { 'react-only': 2, 'not applicable': 1 },
			'Not applicable': { 'react-only': 1, 'not applicable': 1 },
		});
		assert.deepEqual(summary.out.unproven, ['menu-2', 'menu-3', 'menu-6']);
		const map = renderMap([{ primitive: 'Menu', state: 'rewrite', inventory: 'menu' }], { menu: summary });
		assert.match(map, /\| 0\/1 \(0%\), 1 open, 3 react-only, 2 not applicable +\|/);
		assert.match(map, /"N react-only" and "N not applicable" count the tests of React itself/);
	});

	it('shows a library that has only traces out of the total', () => {
		const only = '1. `ngp-1` **x** (browser; not applicable)';
		const summary = summarize(score(parseTraces(only), []));
		const map = renderMap([{ primitive: 'X', state: 'rewrite', inventory: 'x' }], { x: summary });
		assert.match(map, /\| none listed +\| none listed, 1 not applicable +\|/);
	});

	it('shows own, 1.x and third-party libraries that have only traces out of the total', () => {
		const markdown = [
			'- 1.x tests of the menu. Ids `onex-<n>`.',
			'- shadcn third-party lib vaul: ids `vaul-<n>`.',
			'1. `own-1` **x** (browser; react-only)',
			'2. `onex-1` **y** (browser; not applicable)',
			'3. `vaul-1` **z** (browser; not applicable)',
		].join('\n');
		const prefixes = parseIdSources(markdown);
		const summary = summarize(
			score(parseTraces(markdown), [], () => false, prefixes),
			prefixes,
		);
		const map = renderMap([{ primitive: 'X', state: 'rewrite', inventory: 'x', thirdParty: 'vaul' }], {
			x: summary,
		});
		const row = map.split('\n').find((line) => line.includes('| X '));
		assert.deepEqual(
			row
				?.split('|')
				.slice(5, -1)
				.map((cell) => cell.trim()),
			[
				'none listed',
				'none listed, 1 not applicable',
				'vaul: none listed, 1 not applicable',
				'own traces: none listed, 1 react-only',
			],
		);
	});

	it('warns once per inventory with the ids whose note names no file and line', () => {
		const results = score(parseTraces(markdown), []);
		assert.deepEqual(whats(unprovenWarning(results)), [
			'3 react-only or not applicable traces name no <file>:<line> evidence: menu-2, menu-3, menu-6',
		]);
		assert.deepEqual(unprovenWarning(score(parseTraces('1. `menu-1` **x** (browser; react-only: a/b.tsx:3)'), [])), []);
	});

	it('lists the traces whose note names no file and line', () => {
		assert.equal(
			unprovenReport('menu', score(parseTraces(markdown), [])),
			[
				'menu: 3 react-only or not applicable traces without <file>:<line> evidence',
				'  menu-2 (react-only): render prop',
				'  menu-3 (not applicable): writes top and left',
				'  menu-6 (not applicable): a prop we do not have',
			].join('\n'),
		);
	});
});

describe('the map is generated, not committed', () => {
	const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
	const rows = [{ step: 1, primitive: 'Popover', state: 'done' }];

	function withRoadmap(text, run) {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-map-'));
		try {
			mkdirSync(path.join(root, 'tools/parity'), { recursive: true });
			if (text !== undefined) writeFileSync(path.join(root, 'tools/parity/roadmap.json'), text);
			return run(root);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	}

	it('writes PARITY.md without --check', () => {
		withRoadmap(JSON.stringify(rows), (root) => {
			const { map, wrote } = runMap(root, {}, false);
			assert.equal(wrote, true);
			assert.equal(readFileSync(path.join(root, 'PARITY.md'), 'utf8'), map);
			assert.match(map, /\| 1 +\| Popover +\| done +\|/);
		});
	});

	it('with --check renders the map and neither writes PARITY.md nor needs one', () => {
		withRoadmap(JSON.stringify(rows), (root) => {
			const { map, wrote } = runMap(root, {}, true);
			assert.equal(wrote, false);
			assert.equal(existsSync(path.join(root, 'PARITY.md')), false);
			assert.equal(map, renderMap(rows, {}));
		});
	});

	it('with --check passes over a PARITY.md that differs from the map, and leaves it alone', () => {
		withRoadmap(JSON.stringify(rows), (root) => {
			writeFileSync(path.join(root, 'PARITY.md'), 'an old map\n');
			assert.equal(runMap(root, {}, true).map, renderMap(rows, {}));
			assert.equal(readFileSync(path.join(root, 'PARITY.md'), 'utf8'), 'an old map\n');
		});
	});

	it('refuses a roadmap that is missing, not a list, or has a row without primitive or state', () => {
		const refusals = [
			[undefined, 'does not exist'],
			['{ not json', 'is not a JSON list'],
			['{"primitive":"Popover","state":"done"}', 'is not a JSON list'],
			[
				'[{"primitive":"Popover","state":"done"},{"primitive":"Menu"}]',
				'has no `primitive` or no `state` text in row 2',
			],
			['[{"state":"done"}]', 'has no `primitive` or no `state` text in row 1'],
			['[null]', 'has no `primitive` or no `state` text in row 1'],
		];
		for (const [text, problem] of refusals) {
			withRoadmap(text, (root) => {
				for (const check of [true, false]) {
					assert.throws(
						() => runMap(root, {}, check),
						(error) => {
							assert.ok(error instanceof ParityError);
							assert.deepEqual(error.problems, [MESSAGES.roadmap(problem)]);
							whats(error.problems);
							return true;
						},
					);
				}
				assert.equal(existsSync(path.join(root, 'PARITY.md')), false);
			});
		}
	});

	it('reads the roadmap of this repo', () => {
		assert.ok(readRoadmap(REPO).length > 0);
	});

	it('keeps PARITY.md out of git: ignored and not tracked', () => {
		const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8' }).trim();
		assert.equal(git('ls-files', '--', 'PARITY.md'), '');
		assert.equal(git('check-ignore', '--no-index', 'PARITY.md'), 'PARITY.md');
	});
});
