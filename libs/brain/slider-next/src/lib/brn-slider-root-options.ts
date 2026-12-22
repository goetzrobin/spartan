import { booleanAttribute } from '@angular/core';
import type { BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import { brnFormatLocaleOf, type BrnLocale } from '@spartan-ng/brain/progress-next';
import { brnSliderParseValue, brnSliderValuesEqual, type BrnSliderNumericValue } from './model/brn-slider-numbers';

export const BRN_SLIDER_CONTROL_OPTIONS: BrnFormControlOptions<BrnSliderNumericValue | null> = {
	idPrefix: 'brn-slider-',
	equalProposal: 'refused',
	focusScope: 'registered',
	empty: null,
	filled: () => true,
	parse: brnSliderParseValue,
	parseInput: (raw) => (raw === undefined ? undefined : brnSliderParseValue(raw)),
	equal: brnSliderValuesEqual,
};

export const BRN_SLIDER_INPUT_SUFFIX = '-input';
export const BRN_SLIDER_LABEL_SUFFIX = '-label';

export const BRN_SLIDER_EMPTY_RANGE =
	'BrnSliderRoot: `max` must be greater than `min`. A slider without a range cannot place its thumbs. Fix: set `max` above `min`.';
export const BRN_SLIDER_CONTROL_MARK = 'data-brn-slider-control';

export function brnSliderOptionalNumber(raw: unknown): number | undefined {
	return raw === null || raw === undefined || raw === '' ? undefined : Number(raw);
}

export function brnSliderOptionalBoolean(raw: unknown): boolean | undefined {
	return raw === null || raw === undefined ? undefined : booleanAttribute(raw);
}

export function brnSliderFormatter(
	locale: BrnLocale | null,
	options: Intl.NumberFormatOptions | undefined,
	server: boolean,
): Intl.NumberFormat {
	const resolved = brnFormatLocaleOf(locale, server ? 'server' : 'browser');
	return resolved.kind === 'fixed'
		? new Intl.NumberFormat(resolved.locale, options)
		: new Intl.NumberFormat(undefined, options);
}
