import { type BrnRange, type BrnRangeInputs, brnRangeOf } from './brn-progress-range';

export type BrnProgressState =
	| { readonly kind: 'indeterminate' }
	| { readonly kind: 'progressing'; readonly range: BrnRange }
	| { readonly kind: 'complete'; readonly range: BrnRange };

export type BrnProgressStatus = BrnProgressState['kind'];

export type BrnProgressLegacyState = 'indeterminate' | 'loading' | 'complete';

export interface BrnProgressInputs {
	readonly value: number | null;
	readonly min: number;
	readonly max: number;
}

export function brnProgressOf({ value, min, max }: BrnProgressInputs): BrnProgressState {
	if (value === null || !Number.isFinite(value)) return { kind: 'indeterminate' };
	const range = brnRangeOf({ value, min, max });
	return range.value === max ? { kind: 'complete', range } : { kind: 'progressing', range };
}

export function brnMeterOf(inputs: BrnRangeInputs): BrnRange {
	return brnRangeOf(inputs);
}

export function brnProgressRange(state: BrnProgressState): BrnRange | null {
	switch (state.kind) {
		case 'indeterminate': {
			return null;
		}
		case 'progressing':
		case 'complete': {
			return state.range;
		}
	}
}

export function brnProgressLegacyState(state: BrnProgressState): BrnProgressLegacyState {
	switch (state.kind) {
		case 'indeterminate': {
			return 'indeterminate';
		}
		case 'progressing': {
			return 'loading';
		}
		case 'complete': {
			return 'complete';
		}
	}
}

export type BrnStatusAttribute = '' | null;

export interface BrnProgressAttributes {
	readonly indeterminate: BrnStatusAttribute;
	readonly progressing: BrnStatusAttribute;
	readonly complete: BrnStatusAttribute;
}

const PRESENT: BrnStatusAttribute = '';
const ABSENT: BrnStatusAttribute = null;

export function brnProgressAttributes(state: BrnProgressState): BrnProgressAttributes {
	switch (state.kind) {
		case 'indeterminate': {
			return { indeterminate: PRESENT, progressing: ABSENT, complete: ABSENT };
		}
		case 'progressing': {
			return { indeterminate: ABSENT, progressing: PRESENT, complete: ABSENT };
		}
		case 'complete': {
			return { indeterminate: ABSENT, progressing: ABSENT, complete: PRESENT };
		}
	}
}
