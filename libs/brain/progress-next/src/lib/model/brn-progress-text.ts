import type { BrnProgressState } from './brn-progress-model';
import { BRN_PERCENT_FULL, type BrnRange } from './brn-progress-range';

export const BRN_INDETERMINATE_PROGRESS_TEXT = 'indeterminate progress';

export type BrnRangeNumberFormat = Readonly<Intl.NumberFormatOptions>;

export type BrnRangeText =
	| { readonly kind: 'empty' }
	| { readonly kind: 'number'; readonly value: number; readonly options: BrnRangeNumberFormat };

export type BrnAriaValueTextFn<Raw> = (formattedValue: string, value: Raw) => string;

export type BrnValueLabelFn = (value: number, max: number, min: number) => string;

export type BrnValueTextSource<Raw> =
	| { readonly kind: 'formatted' }
	| { readonly kind: 'explicit'; readonly text: string }
	| { readonly kind: 'aria-value-text'; readonly describe: BrnAriaValueTextFn<Raw> }
	| { readonly kind: 'value-label'; readonly describe: BrnValueLabelFn };

export interface BrnValueTextInputs<Raw> {
	readonly explicit: string | null;
	readonly getAriaValueText: BrnAriaValueTextFn<Raw> | null;
	readonly getValueLabel: BrnValueLabelFn | null;
}

export interface BrnProgressSpoken {
	readonly state: BrnProgressState;
	readonly formatted: string;
	readonly value: number | null;
	readonly min: number;
	readonly max: number;
	readonly source: BrnValueTextSource<number | null>;
}

export interface BrnMeterSpoken {
	readonly range: BrnRange;
	readonly formatted: string;
	readonly value: number;
	readonly min: number;
	readonly max: number;
	readonly source: BrnValueTextSource<number>;
}

const PERCENT_FORMAT: BrnRangeNumberFormat = { style: 'percent' };

export function brnRangeTextOf(range: BrnRange | null, format: BrnRangeNumberFormat | null): BrnRangeText {
	if (range === null) return { kind: 'empty' };
	if (format === null) return { kind: 'number', value: range.percentage / BRN_PERCENT_FULL, options: PERCENT_FORMAT };
	return { kind: 'number', value: range.value, options: format };
}

export function brnValueTextSourceOf<Raw>(inputs: BrnValueTextInputs<Raw>): BrnValueTextSource<Raw> {
	if (inputs.explicit !== null) return { kind: 'explicit', text: inputs.explicit };
	if (inputs.getAriaValueText !== null) return { kind: 'aria-value-text', describe: inputs.getAriaValueText };
	if (inputs.getValueLabel !== null) return { kind: 'value-label', describe: inputs.getValueLabel };
	return { kind: 'formatted' };
}

export function brnMeterAriaValueText({ range, formatted, value, min, max, source }: BrnMeterSpoken): string {
	switch (source.kind) {
		case 'formatted': {
			return formatted;
		}
		case 'explicit': {
			return source.text;
		}
		case 'aria-value-text': {
			return source.describe(formatted, value);
		}
		case 'value-label': {
			return source.describe(range.value, max, min);
		}
	}
}

function indeterminateAriaValueText(value: number | null, source: BrnValueTextSource<number | null>): string {
	switch (source.kind) {
		case 'formatted':
		case 'value-label': {
			return BRN_INDETERMINATE_PROGRESS_TEXT;
		}
		case 'explicit': {
			return source.text;
		}
		case 'aria-value-text': {
			return source.describe('', value);
		}
	}
}

function determinateAriaValueText(range: BrnRange, spoken: BrnProgressSpoken): string {
	const { formatted, value, min, max, source } = spoken;
	switch (source.kind) {
		case 'formatted': {
			return formatted;
		}
		case 'explicit': {
			return source.text;
		}
		case 'aria-value-text': {
			return source.describe(formatted, value);
		}
		case 'value-label': {
			return source.describe(range.value, max, min);
		}
	}
}

export function brnProgressAriaValueText(spoken: BrnProgressSpoken): string {
	switch (spoken.state.kind) {
		case 'indeterminate': {
			return indeterminateAriaValueText(spoken.value, spoken.source);
		}
		case 'progressing':
		case 'complete': {
			return determinateAriaValueText(spoken.state.range, spoken);
		}
	}
}
