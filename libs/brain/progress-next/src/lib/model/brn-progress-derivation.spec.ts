import { commands } from 'vitest/browser';
import {
	brnMeterOf,
	brnProgressAttributes,
	brnProgressLegacyState,
	brnProgressOf,
	brnProgressRange,
	type BrnProgressState,
} from './brn-progress-model';
import { brnClamp, brnIndicatorStyle, type BrnRange, brnRangeOf } from './brn-progress-range';

const NAN = Number.NaN;
const UP = Number.POSITIVE_INFINITY;
const DOWN = Number.NEGATIVE_INFINITY;

interface RangeRow {
	readonly name: string;
	readonly value: number;
	readonly min: number;
	readonly max: number;
	readonly range: BrnRange;
}

const rangeRows: readonly RangeRow[] = [
	{ name: 'the start of the default range', value: 0, min: 0, max: 100, range: { value: 0, percentage: 0 } },
	{ name: 'inside the default range', value: 30, min: 0, max: 100, range: { value: 30, percentage: 30 } },
	{ name: 'a fraction', value: 33.333, min: 0, max: 100, range: { value: 33.333, percentage: 33.333 } },
	{ name: 'the end of the default range', value: 100, min: 0, max: 100, range: { value: 100, percentage: 100 } },
	{ name: 'a custom max', value: 50, min: 0, max: 200, range: { value: 50, percentage: 25 } },
	{ name: 'a unit range', value: 0.5, min: 0, max: 1, range: { value: 0.5, percentage: 50 } },
	{ name: 'a custom min and max', value: 30, min: 20, max: 40, range: { value: 30, percentage: 50 } },
	{ name: 'the start of a custom range', value: 50, min: 50, max: 100, range: { value: 50, percentage: 0 } },
	{ name: 'above max', value: 150, min: 0, max: 100, range: { value: 100, percentage: 100 } },
	{ name: 'above a custom max', value: 50, min: 0, max: 40, range: { value: 40, percentage: 100 } },
	{ name: 'below min', value: -10, min: 0, max: 100, range: { value: 0, percentage: 0 } },
	{ name: 'below a custom min', value: 10, min: 20, max: 40, range: { value: 20, percentage: 0 } },
	{ name: 'min equal to max, value on it', value: 5, min: 5, max: 5, range: { value: 5, percentage: 0 } },
	{ name: 'min equal to max, value above it', value: 7, min: 5, max: 5, range: { value: 5, percentage: 100 } },
	{ name: 'min equal to max, value below it', value: 3, min: 5, max: 5, range: { value: 5, percentage: 0 } },
	{ name: 'a negative max', value: 10, min: 0, max: -50, range: { value: 0, percentage: 0 } },
	{ name: 'not a number', value: NAN, min: 0, max: 100, range: { value: 0, percentage: 0 } },
	{ name: 'not a number in a custom range', value: NAN, min: 20, max: 40, range: { value: 20, percentage: 0 } },
	{ name: 'positive infinity', value: UP, min: 0, max: 100, range: { value: 100, percentage: 100 } },
	{ name: 'negative infinity', value: DOWN, min: 0, max: 100, range: { value: 0, percentage: 0 } },
];

interface ProgressRow {
	readonly name: string;
	readonly value: number | null;
	readonly min: number;
	readonly max: number;
	readonly state: BrnProgressState;
}

const INDETERMINATE: BrnProgressState = { kind: 'indeterminate' };

const progressRows: readonly ProgressRow[] = [
	{ name: 'no value', value: null, min: 0, max: 100, state: INDETERMINATE },
	{ name: 'not a number', value: NAN, min: 0, max: 100, state: INDETERMINATE },
	{ name: 'positive infinity', value: UP, min: 0, max: 100, state: INDETERMINATE },
	{ name: 'negative infinity', value: DOWN, min: 0, max: 100, state: INDETERMINATE },
	{
		name: 'the start of the range',
		value: 0,
		min: 0,
		max: 100,
		state: { kind: 'progressing', range: { value: 0, percentage: 0 } },
	},
	{
		name: 'inside the range',
		value: 50,
		min: 0,
		max: 100,
		state: { kind: 'progressing', range: { value: 50, percentage: 50 } },
	},
	{
		name: 'the start of a custom range',
		value: 50,
		min: 50,
		max: 100,
		state: { kind: 'progressing', range: { value: 50, percentage: 0 } },
	},
	{
		name: 'below min',
		value: 10,
		min: 20,
		max: 40,
		state: { kind: 'progressing', range: { value: 20, percentage: 0 } },
	},
	{
		name: 'the end of the range',
		value: 100,
		min: 0,
		max: 100,
		state: { kind: 'complete', range: { value: 100, percentage: 100 } },
	},
	{
		name: 'above max',
		value: 45,
		min: 0,
		max: 40,
		state: { kind: 'complete', range: { value: 40, percentage: 100 } },
	},
	{
		name: 'min equal to max',
		value: 5,
		min: 5,
		max: 5,
		state: { kind: 'complete', range: { value: 5, percentage: 0 } },
	},
	{
		name: 'a negative max',
		value: 10,
		min: 0,
		max: -50,
		state: { kind: 'progressing', range: { value: 0, percentage: 0 } },
	},
];

function declared(source: string, union: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	return [...new Set([...block.matchAll(/\bkind: '([^']+)'/g)].map((match) => match[1] ?? ''))].sort();
}

describe('brnClamp', () => {
	it.each([
		[5, 0, 10, 5],
		[-1, 0, 10, 0],
		[11, 0, 10, 10],
		[UP, 0, 10, 10],
		[DOWN, 0, 10, 0],
		[5, 10, 0, 10],
	])('clamps %s into %s..%s as %s', (value, min, max, expected) => {
		expect(brnClamp(value, min, max)).toBe(expected);
	});
});

describe('brnRangeOf', () => {
	it.each(rangeRows)(
		'$name: value $value in $min..$max [mtr-2, mtr-3, mtr-4, mtr-21, ngmtr-17, ngmtr-18, ngmtr-19]',
		({ value, min, max, range }) => {
			expect(brnRangeOf({ value, min, max })).toEqual(range);
		},
	);

	it('is what a meter shows, whatever the value [mtr-21]', () => {
		for (const { value, min, max, range } of rangeRows) expect(brnMeterOf({ value, min, max })).toEqual(range);
	});

	it('never yields a percentage outside 0..100 or a value that is not a number', () => {
		const samples = [NAN, UP, DOWN, -1e9, -1, 0, 0.5, 1, 99, 100, 101, 1e9];
		for (const value of samples) {
			for (const min of [-100, 0, 5, 100]) {
				for (const max of [-100, 0, 5, 100]) {
					const range = brnRangeOf({ value, min, max });
					expect(range.percentage).toBeGreaterThanOrEqual(0);
					expect(range.percentage).toBeLessThanOrEqual(100);
					expect(Number.isNaN(range.value)).toBe(false);
				}
			}
		}
	});
});

describe('brnIndicatorStyle', () => {
	it('sets no style while the range is unknown [prg-4]', () => {
		expect(brnIndicatorStyle(null)).toEqual({ insetInlineStart: null, height: null, widthPercent: null });
	});

	it.each([0, 33, 100])('starts at the inline start and is %s% wide [prg-2, prg-3, mtr-5, mtr-6]', (percentage) => {
		expect(brnIndicatorStyle({ value: percentage, percentage })).toEqual({
			insetInlineStart: '0px',
			height: 'inherit',
			widthPercent: percentage,
		});
	});
});

describe('brnProgressOf', () => {
	it.each(progressRows)(
		'$name: value $value in $min..$max is $state.kind [prg-18, prg-19, prg-20, ngprg-20, ng-prg-2]',
		({ value, min, max, state }) => {
			expect(brnProgressOf({ value, min, max })).toEqual(state);
		},
	);

	it('has a row for every kind of progress state', async () => {
		const source = await commands.readFile('progress-next/src/lib/model/brn-progress-model.ts');
		expect([...new Set(progressRows.map((row) => row.state.kind))].sort()).toEqual(
			declared(source, 'BrnProgressState'),
		);
	});

	it('reads the range of a determinate state and none of an indeterminate one', () => {
		expect(progressRows.map((row) => brnProgressRange(row.state))).toEqual(
			progressRows.map((row) => (row.state.kind === 'indeterminate' ? null : row.state.range)),
		);
	});

	it('names each state the way 1.x did', () => {
		expect(brnProgressLegacyState({ kind: 'indeterminate' })).toBe('indeterminate');
		expect(brnProgressLegacyState({ kind: 'progressing', range: { value: 0, percentage: 0 } })).toBe('loading');
		expect(brnProgressLegacyState({ kind: 'complete', range: { value: 1, percentage: 100 } })).toBe('complete');
	});

	it('marks exactly one status attribute for each state [prg-13]', () => {
		expect(brnProgressAttributes({ kind: 'indeterminate' })).toEqual({
			indeterminate: '',
			progressing: null,
			complete: null,
		});
		expect(brnProgressAttributes({ kind: 'progressing', range: { value: 0, percentage: 0 } })).toEqual({
			indeterminate: null,
			progressing: '',
			complete: null,
		});
		expect(brnProgressAttributes({ kind: 'complete', range: { value: 1, percentage: 100 } })).toEqual({
			indeterminate: null,
			progressing: null,
			complete: '',
		});
	});
});
