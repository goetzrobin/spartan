import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compare, lower, missing } from '../lib/compare.mjs';
import {
	componentOf,
	countExplicitState,
	EXPLICIT_STATE_FILES,
	formatExplicitStateReport,
	MISSING_MODEL,
	PURE_BUCKET,
	SHARED_BUCKET,
	startAtZero,
} from '../lib/explicit-state.mjs';

const fields = '@nx/workspace-overlay-no-mutable-fields';
const timers = '@nx/workspace-overlay-no-raw-timers';
const rules = [fields, timers];
const files = [
	'libs/brain/popover-next/src/index.ts',
	'libs/brain/popover-next/src/lib/brn-popover.ts',
	'libs/brain/popover-next/src/lib/model/brn-popover-model.ts',
	'libs/brain/tooltip-next/src/lib/brn-tooltip.ts',
	'libs/brain/tooltip-next/src/lib/brn-tooltip-model.ts',
];

describe('componentOf', () => {
	it('names the -next entry point a file belongs to', () => {
		assert.equal(componentOf('libs/brain/tooltip-next/src/lib/brn-tooltip.ts'), 'tooltip-next');
		assert.equal(componentOf('libs\\brain\\menu-next\\src\\lib\\model\\x.ts'), 'menu-next');
	});

	it('puts the shared time building blocks of core in their own core bucket', () => {
		assert.equal(componentOf('libs/brain/core/src/time/brn-time-executor.ts'), SHARED_BUCKET);
		assert.equal(componentOf('libs\\brain\\core\\src\\time\\brn-time.ts'), SHARED_BUCKET);
		assert.equal(componentOf('libs/brain/core/src/helpers/brn-program.ts'), undefined);
		assert.ok(EXPLICIT_STATE_FILES.includes('libs/brain/core/src/time/**/*.ts'));
	});

	it('counts the filter program of core in the core bucket, and no other helper', () => {
		assert.equal(componentOf('libs/brain/core/src/helpers/brn-filter-program.ts'), SHARED_BUCKET);
		assert.equal(componentOf('libs\\brain\\core\\src\\helpers\\brn-filter-program.ts'), SHARED_BUCKET);
		assert.equal(componentOf('libs/brain/core/src/helpers/brn-filter-program.spec.ts'), undefined);
		assert.ok(EXPLICIT_STATE_FILES.includes('libs/brain/core/src/helpers/brn-filter-program.ts'));
	});

	it('puts every file of the pure entry point of core in its own core-pure bucket', () => {
		assert.equal(componentOf('libs/brain/core/pure/src/brn-units.ts'), PURE_BUCKET);
		assert.equal(componentOf('libs\\brain\\core\\pure\\src\\typeahead.ts'), PURE_BUCKET);
		assert.equal(componentOf('libs/brain/core/pure/nested/anything.ts'), PURE_BUCKET);
		assert.equal(componentOf('libs/brain/core/src/helpers/pure/x.ts'), undefined);
		assert.ok(EXPLICIT_STATE_FILES.includes('libs/brain/core/pure/**/*.ts'));
	});

	it('ignores files outside a -next entry point', () => {
		assert.equal(componentOf('libs/brain/tooltip/src/lib/brn-tooltip.ts'), undefined);
		assert.equal(componentOf('libs/helm/tooltip-next/src/lib/hlm-tooltip.ts'), undefined);
	});
});

describe('countExplicitState', () => {
	it('counts findings per rule and per component and lists components with no finding as zero', () => {
		const findings = [
			{ relativePath: files[3], ruleId: fields, line: 70 },
			{ relativePath: files[3], ruleId: fields, line: 71 },
			{ relativePath: files[3], ruleId: timers, line: 282 },
			{ relativePath: files[1], ruleId: timers, line: 5 },
			{ relativePath: files[1], ruleId: 'some-other-rule', line: 5 },
		];
		const counts = countExplicitState(findings, files, rules);
		assert.deepEqual(counts[fields], { 'popover-next': 0, 'tooltip-next': 2 });
		assert.deepEqual(counts[timers], { 'popover-next': 1, 'tooltip-next': 1 });
	});

	it('counts the findings of the core bucket per rule, and never asks core for a model', () => {
		const core = 'libs/brain/core/src/time/brn-time-executor.ts';
		const findings = [{ relativePath: core, ruleId: fields, line: 32 }];
		const counts = countExplicitState(findings, [...files, core], rules);
		assert.deepEqual(counts[fields], { core: 1, 'popover-next': 0, 'tooltip-next': 0 });
		assert.deepEqual(counts[timers], { core: 0, 'popover-next': 0, 'tooltip-next': 0 });
		assert.deepEqual(counts[MISSING_MODEL], { 'popover-next': 0, 'tooltip-next': 1 });
	});

	it('counts the findings of the core-pure bucket per rule, and never asks it for a model', () => {
		const pure = 'libs/brain/core/pure/src/brn-units.ts';
		const findings = [{ relativePath: pure, ruleId: timers, line: 3 }];
		const counts = countExplicitState(findings, [...files, pure], rules);
		assert.deepEqual(counts[timers], { 'core-pure': 1, 'popover-next': 0, 'tooltip-next': 0 });
		assert.deepEqual(counts[fields], { 'core-pure': 0, 'popover-next': 0, 'tooltip-next': 0 });
		assert.deepEqual(counts[MISSING_MODEL], { 'popover-next': 0, 'tooltip-next': 1 });
	});

	it('marks a component that has no file in a model directory', () => {
		const counts = countExplicitState([], files, rules);
		assert.deepEqual(counts[MISSING_MODEL], { 'popover-next': 0, 'tooltip-next': 1 });
	});

	it('skips a component that declares itself stateless and has no finding in any rule', () => {
		const counts = countExplicitState([], files, rules, ['tooltip-next']);
		assert.deepEqual(counts[MISSING_MODEL], { 'popover-next': 0, 'tooltip-next': 0 });
	});

	it('counts a declared stateless component again as soon as it has a finding in any rule', () => {
		const findings = [{ relativePath: files[3], ruleId: timers, line: 12 }];
		const counts = countExplicitState(findings, files, rules, ['tooltip-next']);
		assert.deepEqual(counts[MISSING_MODEL], { 'popover-next': 0, 'tooltip-next': 1 });
	});

	it('counts a component that declares itself stateless although it has a model', () => {
		const counts = countExplicitState([], files, rules, ['popover-next']);
		assert.deepEqual(counts[MISSING_MODEL], { 'popover-next': 1, 'tooltip-next': 1 });
	});
});

describe('startAtZero', () => {
	const baseline = { explicitState: { [fields]: { 'tooltip-next': 7 } }, lint: { any: { brain: 3 } } };

	it('gives a component that is new to a known rule a baseline of zero, so its first finding fails', () => {
		const current = { explicitState: { [fields]: { 'tooltip-next': 7, 'select-next': 2 } } };
		const filled = startAtZero(baseline, current, 'explicitState');
		assert.deepEqual(missing(filled, current), []);
		assert.deepEqual(compare(filled, current).raised, [
			{ section: 'explicitState', metric: fields, library: 'select-next', baseline: 0, current: 2 },
		]);
	});

	it('keeps the zero when the baseline is updated, so --update cannot admit the new findings', () => {
		const current = { explicitState: { [fields]: { 'tooltip-next': 7, 'select-next': 2 } } };
		const next = lower(startAtZero(baseline, current, 'explicitState'), current);
		assert.equal(next.explicitState[fields]['select-next'], 0);
	});

	it('leaves a rule that is new to the baseline to be recorded at its current count', () => {
		const current = { explicitState: { [timers]: { 'tooltip-next': 4 } } };
		const filled = startAtZero(baseline, current, 'explicitState');
		assert.deepEqual(missing(filled, current), [
			{ section: 'explicitState', metric: timers, library: 'tooltip-next', current: 4 },
		]);
	});

	it('does not touch other sections or the given baseline', () => {
		const current = { lint: { any: { brain: 3, helm: 1 } }, explicitState: { [fields]: { 'menu-next': 1 } } };
		const filled = startAtZero(baseline, current, 'explicitState');
		assert.equal(filled.lint.any.helm, undefined);
		assert.equal(baseline.explicitState[fields]['menu-next'], undefined);
	});
});

describe('formatExplicitStateReport', () => {
	it('lists each rule with its total, its components and its files, worst file first', () => {
		const findings = [
			{ relativePath: files[1], ruleId: timers, line: 5 },
			{ relativePath: files[3], ruleId: timers, line: 282 },
			{ relativePath: files[3], ruleId: timers, line: 289 },
		];
		const report = formatExplicitStateReport(countExplicitState(findings, files, [timers]), findings);
		assert.deepEqual(report.split('\n').slice(0, 5), [
			`${timers}: 3`,
			'  popover-next: 1',
			'  tooltip-next: 2',
			`    2  ${files[3]}:282,289`,
			`    1  ${files[1]}:5`,
		]);
	});
});

describe('the explicit-state config', () => {
	const root = fileURLToPath(new URL('../../..', import.meta.url));
	const eslint = new ESLint({
		cwd: root,
		overrideConfigFile: path.join(root, 'tools/ratchet/eslint.explicit-state.config.cjs'),
	});
	const severityOf = async (file, rule) => {
		const config = await eslint.calculateConfigForFile(path.join(root, file));
		return config?.rules?.[rule]?.[0];
	};
	const pureRules = [
		'@nx/workspace-overlay-pure-model',
		'@nx/workspace-overlay-no-module-state',
		'@nx/workspace-overlay-no-closure-state',
		'@nx/workspace-overlay-no-raw-timers',
		'@nx/workspace-overlay-shared-vocabulary',
	];

	it('holds every file of the pure entry point of core to the pure-model rules', async () => {
		for (const file of ['libs/brain/core/pure/src/brn-units.ts', 'libs/brain/core/pure/src/nested/later.ts']) {
			for (const rule of pureRules) assert.equal(await severityOf(file, rule), 2, `${rule} on ${file}`);
		}
	});

	it('holds the filter program of core to every rule a -next file outside a model has', async () => {
		const rulesOf = async (file) => {
			const config = await eslint.calculateConfigForFile(path.join(root, file));
			return Object.keys(config?.rules ?? {}).sort();
		};
		const expected = await rulesOf('libs/brain/filter-next/src/lib/brn-filter-program.ts');
		assert.ok(expected.includes('@nx/workspace-overlay-no-signal-fields'));
		assert.deepEqual(await rulesOf('libs/brain/core/src/helpers/brn-filter-program.ts'), expected);
		assert.deepEqual(await rulesOf('libs/brain/core/src/helpers/brn-program.ts'), []);
	});

	it('holds the model files of a -next entry point to the pure-model rule, and nothing else in core', async () => {
		assert.equal(await severityOf('libs/brain/menu-next/src/lib/model/brn-menu-model.ts', pureRules[0]), 2);
		assert.equal(await severityOf('libs/brain/menu-next/src/lib/brn-menu-popup.ts', pureRules[0]), undefined);
		assert.equal(await severityOf('libs/brain/core/src/helpers/brn-program.ts', pureRules[0]), undefined);
	});
});
