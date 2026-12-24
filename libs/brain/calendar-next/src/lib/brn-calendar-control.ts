import { inject, Injector, type Provider } from '@angular/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import {
	BRN_FORM_CONTROL_OPTIONS,
	brnMultipleStart,
	type BrnFormControlOptions,
} from '@spartan-ng/brain/form-control-next';
import { BRN_CALENDAR } from './brn-calendar-token';
import { brnCalendarSameDay } from './model/brn-calendar-dates';
import type { BrnCalendarMatchers } from './model/brn-calendar-matchers';
import {
	brnCalendarValueFilled,
	brnCalendarValueFrom,
	brnCalendarValuesMatch,
	type BrnCalendarValue,
} from './model/brn-calendar-selection';
import { brnCalendarSameOrInvalid, brnCalendarValidValue } from './model/brn-calendar-valid';

export type BrnCalendarDateDisabled<D> = BrnCalendarMatchers<D>;
export type BrnCalendarDateHidden<D> = BrnCalendarMatchers<D>;

export const BRN_CALENDAR_NEVER = false;

function brnCalendarControlOptions<D>(): BrnFormControlOptions<BrnCalendarValue<D>> {
	const dates = injectDateAdapter<D>();
	const injector = inject(Injector);
	const same = brnCalendarSameOrInvalid<D>(dates, (one, other) => brnCalendarSameDay(dates, one, other));
	return {
		idPrefix: 'brn-calendar-',
		equalProposal: 'refused',
		empty: null,
		start: () => brnMultipleStart(injector.get(BRN_CALENDAR).settings.mode() === 'multiple'),
		filled: (value) => brnCalendarValueFilled(brnCalendarValidValue(dates, value)),
		parse: (raw) => brnCalendarValueFrom<D>(raw),
		parseInput: (raw) => (raw === undefined ? undefined : brnCalendarValueFrom<D>(raw)),
		equal: (a, b) => brnCalendarValuesMatch(same, a, b),
	};
}

export function provideBrnCalendarControl(): Provider {
	return { provide: BRN_FORM_CONTROL_OPTIONS, useFactory: brnCalendarControlOptions };
}
