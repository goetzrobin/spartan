import type { BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import type { BrnCalendarDates } from './model/brn-calendar-dates';
import type { BrnCalendarMatchers } from './model/brn-calendar-matchers';
import {
	type BrnCalendarValue,
	brnCalendarValueFilled,
	brnCalendarValueFrom,
	brnCalendarValuesEqual,
} from './model/brn-calendar-selection';
import { brnCalendarValidValue } from './model/brn-calendar-valid';

export type BrnCalendarDateDisabled<D> = BrnCalendarMatchers<D>;
export type BrnCalendarDateHidden<D> = BrnCalendarMatchers<D>;

export const BRN_CALENDAR_NEVER = false;

export function brnCalendarControlOptions<D>(dates: BrnCalendarDates<D>): BrnFormControlOptions<BrnCalendarValue<D>> {
	return {
		idPrefix: 'brn-calendar-',
		equalProposal: 'refused',
		empty: null,
		filled: (value) => brnCalendarValueFilled(brnCalendarValidValue(dates, value)),
		parse: (raw) => brnCalendarValueFrom<D>(raw),
		parseInput: (raw) => (raw === undefined ? undefined : brnCalendarValueFrom<D>(raw)),
		equal: (a, b) => brnCalendarValuesEqual(dates, brnCalendarValidValue(dates, a), brnCalendarValidValue(dates, b)),
	};
}
