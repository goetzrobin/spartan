import type { BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import type { BrnCalendarDates } from './model/brn-calendar-dates';
import type { BrnCalendarMatchers } from './model/brn-calendar-matchers';
import { type BrnCalendarValue, brnCalendarValueFilled, brnCalendarValuesEqual } from './model/brn-calendar-selection';

export type BrnCalendarDateDisabled<D> = BrnCalendarMatchers<D>;
export type BrnCalendarDateHidden<D> = BrnCalendarMatchers<D>;

export const BRN_CALENDAR_NEVER = false;

export function brnCalendarControlOptions<D>(dates: BrnCalendarDates<D>): BrnFormControlOptions<BrnCalendarValue<D>> {
	return {
		idPrefix: 'brn-calendar-',
		equalProposal: 'refused',
		empty: null,
		filled: brnCalendarValueFilled,
		parse: (raw) => (raw ?? null) as BrnCalendarValue<D>,
		parseInput: (raw) => (raw === undefined ? undefined : ((raw ?? null) as BrnCalendarValue<D>)),
		equal: (a, b) => brnCalendarValuesEqual(dates, a, b),
	};
}
