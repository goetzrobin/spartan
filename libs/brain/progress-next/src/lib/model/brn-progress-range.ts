export const BRN_RANGE_DEFAULT_MIN = 0;
export const BRN_RANGE_DEFAULT_MAX = 100;
export const BRN_PERCENT_EMPTY = 0;
export const BRN_PERCENT_FULL = 100;

export interface BrnRangeInputs {
	readonly value: number;
	readonly min: number;
	readonly max: number;
}

export interface BrnRange {
	readonly value: number;
	readonly percentage: number;
}

export function brnClamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(value, max));
}

export function brnRangeOf({ value, min, max }: BrnRangeInputs): BrnRange {
	const position = ((value - min) * BRN_PERCENT_FULL) / (max - min);
	return {
		value: brnClamp(Number.isNaN(value) ? min : value, min, max),
		percentage: brnClamp(Number.isNaN(position) ? BRN_PERCENT_EMPTY : position, BRN_PERCENT_EMPTY, BRN_PERCENT_FULL),
	};
}

export interface BrnIndicatorStyle {
	readonly insetInlineStart: string | null;
	readonly height: string | null;
	readonly widthPercent: number | null;
}

const INDICATOR_START = '0px';
const INDICATOR_HEIGHT = 'inherit';

export function brnIndicatorStyle(range: BrnRange | null): BrnIndicatorStyle {
	if (range === null) return { insetInlineStart: null, height: null, widthPercent: null };
	return { insetInlineStart: INDICATOR_START, height: INDICATOR_HEIGHT, widthPercent: range.percentage };
}
