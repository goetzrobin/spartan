import type { BrnModifierKey, BrnTextDirection } from '@spartan-ng/brain/core';
import { type BrnCalendarLimits, type BrnCalendarSearchStep, brnCalendarWithin } from './brn-calendar-availability';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	BRN_CALENDAR_MONTHS_PER_YEAR,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarShiftDays,
	brnCalendarShiftMonths,
} from './brn-calendar-dates';
import type { BrnCalendarContext } from './brn-calendar-model';

export interface BrnCalendarKeyMove<D> {
	readonly target: D;
	readonly step: BrnCalendarSearchStep;
	readonly limits: BrnCalendarLimits<D>;
}

export function brnCalendarKeyMove<D>(
	context: BrnCalendarContext<D>,
	key: string,
	modifiers: readonly BrnModifierKey[],
	date: D,
	direction: BrnTextDirection,
): BrnCalendarKeyMove<D> | null {
	const { dates } = context;
	const forward: BrnCalendarSearchStep = direction === 'rtl' ? -1 : 1;
	const shifted = modifiers.length === 1 && modifiers[0] === 'Shift';
	if (modifiers.length > 0 && !(shifted && (key === 'PageUp' || key === 'PageDown'))) return null;
	const month = brnCalendarWithin(context, brnCalendarMonthStart(dates, date), brnCalendarMonthEnd(dates, date));
	switch (key) {
		case 'ArrowRight': {
			return { target: brnCalendarShiftDays(dates, date, forward), step: forward, limits: context };
		}
		case 'ArrowLeft': {
			return { target: brnCalendarShiftDays(dates, date, -forward), step: forward === 1 ? -1 : 1, limits: context };
		}
		case 'ArrowDown': {
			return { target: brnCalendarShiftDays(dates, date, BRN_CALENDAR_DAYS_PER_WEEK), step: 1, limits: context };
		}
		case 'ArrowUp': {
			return { target: brnCalendarShiftDays(dates, date, -BRN_CALENDAR_DAYS_PER_WEEK), step: -1, limits: context };
		}
		case 'Home': {
			return { target: brnCalendarMonthStart(dates, date), step: 1, limits: month };
		}
		case 'End': {
			return { target: brnCalendarMonthEnd(dates, date), step: -1, limits: month };
		}
		case 'PageUp': {
			const target = brnCalendarShiftMonths(dates, date, shifted ? -BRN_CALENDAR_MONTHS_PER_YEAR : -1);
			return { target, step: -1, limits: context };
		}
		case 'PageDown': {
			const target = brnCalendarShiftMonths(dates, date, shifted ? BRN_CALENDAR_MONTHS_PER_YEAR : 1);
			return { target, step: 1, limits: context };
		}
	}
	return null;
}
