import { commands } from 'vitest/browser';
import { BRN_SERVER_FORMAT_LOCALE, brnFormatLocaleOf } from './brn-progress-locale';
import type { BrnProgressState } from './brn-progress-model';
import {
	BRN_INDETERMINATE_PROGRESS_TEXT,
	brnMeterAriaValueText,
	brnProgressAriaValueText,
	brnRangeTextOf,
	type BrnValueTextSource,
	brnValueTextSourceOf,
} from './brn-progress-text';

const USD = { style: 'currency', currency: 'USD' } as const;
const describeFormatted = (formatted: string, value: number | null) => `${formatted}|${value}`;
const describeValue = (value: number, max: number, min: number) => `${value} in [${min}, ${max}]`;

const INDETERMINATE: BrnProgressState = { kind: 'indeterminate' };
const PROGRESSING: BrnProgressState = { kind: 'progressing', range: { value: 40, percentage: 100 } };
const COMPLETE: BrnProgressState = { kind: 'complete', range: { value: 40, percentage: 100 } };

const sources = {
	formatted: { kind: 'formatted' },
	explicit: { kind: 'explicit', text: 'by hand' },
	'aria-value-text': { kind: 'aria-value-text', describe: describeFormatted },
	'value-label': { kind: 'value-label', describe: describeValue },
} as const satisfies Record<string, BrnValueTextSource<number | null>>;
type Source = keyof typeof sources;

const states = { indeterminate: INDETERMINATE, progressing: PROGRESSING, complete: COMPLETE } as const;
type Kind = keyof typeof states;

const spoken: Record<Kind, Record<Source, string>> = {
	indeterminate: {
		formatted: 'indeterminate progress',
		explicit: 'by hand',
		'aria-value-text': '|null',
		'value-label': 'indeterminate progress',
	},
	progressing: {
		formatted: '$40.00',
		explicit: 'by hand',
		'aria-value-text': '$40.00|50',
		'value-label': '40 in [20, 40]',
	},
	complete: {
		formatted: '$40.00',
		explicit: 'by hand',
		'aria-value-text': '$40.00|50',
		'value-label': '40 in [20, 40]',
	},
};

function declared(source: string, union: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	return [...new Set([...block.matchAll(/\bkind: '([^']+)'/g)].map((match) => match[1] ?? ''))].sort();
}

describe('brnRangeTextOf', () => {
	it('is empty while the value is unknown [prg-20]', () => {
		expect(brnRangeTextOf(null, null)).toEqual({ kind: 'empty' });
		expect(brnRangeTextOf(null, USD)).toEqual({ kind: 'empty' });
	});

	it('is the position in the range as a percentage without a format [prg-14, mtr-18, mtr-19]', () => {
		expect(brnRangeTextOf({ value: 30, percentage: 50 }, null)).toEqual({
			kind: 'number',
			value: 0.5,
			options: { style: 'percent' },
		});
	});

	it('is the clamped value with a format [prg-17, mtr-23]', () => {
		expect(brnRangeTextOf({ value: 40, percentage: 100 }, USD)).toEqual({ kind: 'number', value: 40, options: USD });
	});
});

describe('brnValueTextSourceOf', () => {
	it.each([
		{ explicit: null, getAriaValueText: null, getValueLabel: null, expected: sources.formatted },
		{ explicit: null, getAriaValueText: null, getValueLabel: describeValue, expected: sources['value-label'] },
		{
			explicit: null,
			getAriaValueText: describeFormatted,
			getValueLabel: null,
			expected: sources['aria-value-text'],
		},
		{
			explicit: null,
			getAriaValueText: describeFormatted,
			getValueLabel: describeValue,
			expected: sources['aria-value-text'],
		},
		{ explicit: 'by hand', getAriaValueText: null, getValueLabel: null, expected: sources.explicit },
		{
			explicit: 'by hand',
			getAriaValueText: describeFormatted,
			getValueLabel: describeValue,
			expected: sources.explicit,
		},
	])('picks $expected.kind', ({ expected, ...inputs }) => {
		expect(brnValueTextSourceOf(inputs)).toEqual(expected);
	});
});

describe('brnProgressAriaValueText', () => {
	for (const kind of Object.keys(states) as Kind[]) {
		for (const source of Object.keys(sources) as Source[]) {
			it(`${kind} spoken from ${source} [prg-17, prg-21, ngprg-35, ngprg-36]`, () => {
				expect(
					brnProgressAriaValueText({
						state: states[kind],
						formatted: kind === 'indeterminate' ? '' : '$40.00',
						value: kind === 'indeterminate' ? null : 50,
						min: 20,
						max: 40,
						source: sources[source],
					}),
				).toBe(spoken[kind][source]);
			});
		}
	}

	it('has a row for every progress state and a column for every source of the text', async () => {
		const model = await commands.readFile('progress-next/src/lib/model/brn-progress-model.ts');
		const text = await commands.readFile('progress-next/src/lib/model/brn-progress-text.ts');
		expect(Object.keys(spoken).sort()).toEqual(declared(model, 'BrnProgressState'));
		expect(Object.keys(sources).sort()).toEqual(declared(text, 'BrnValueTextSource'));
		for (const kind of Object.keys(spoken) as Kind[]) expect(Object.keys(spoken[kind])).toEqual(Object.keys(sources));
	});

	it('names the indeterminate text', () => {
		expect(BRN_INDETERMINATE_PROGRESS_TEXT).toBe('indeterminate progress');
	});
});

describe('brnMeterAriaValueText', () => {
	it.each([
		{ source: 'formatted', expected: '$100.00' },
		{ source: 'explicit', expected: 'by hand' },
		{ source: 'aria-value-text', expected: '$100.00|150' },
		{ source: 'value-label', expected: '100 in [0, 100]' },
	] as const)('spoken from $source [mtr-17, mtr-23, ngmtr-21, ngmtr-22]', ({ source, expected }) => {
		expect(
			brnMeterAriaValueText({
				range: { value: 100, percentage: 100 },
				formatted: '$100.00',
				value: 150,
				min: 0,
				max: 100,
				source: sources[source],
			}),
		).toBe(expected);
	});
});

describe('brnFormatLocaleOf', () => {
	it.each([
		{ locale: null, platform: 'server', expected: { kind: 'fixed', locale: 'en-US' } },
		{ locale: null, platform: 'browser', expected: { kind: 'runtime' } },
		{ locale: 'de-DE', platform: 'server', expected: { kind: 'fixed', locale: 'de-DE' } },
		{ locale: 'de-DE', platform: 'browser', expected: { kind: 'fixed', locale: 'de-DE' } },
	] as const)('$locale on the $platform [prg-24, prg-25, mtr-24, mtr-25]', ({ locale, platform, expected }) => {
		expect(brnFormatLocaleOf(locale, platform)).toEqual(expected);
	});

	it('formats with en-US on the server', () => {
		expect(BRN_SERVER_FORMAT_LOCALE).toBe('en-US');
	});
});
