import { brnMonthsInYear } from '@spartan-ng/brain/core/pure';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	type BrnCalendarDates,
	brnCalendarCompareDays,
	brnCalendarMonthEnd,
	brnCalendarShiftDays,
	brnCalendarWeekStart,
} from './brn-calendar-dates';

export type BrnCalendarFirstWeekContainsDate = 1 | 4;

export interface BrnCalendarWeekRules {
	readonly weekStartsOn: number;
	readonly firstWeekContainsDate: BrnCalendarFirstWeekContainsDate;
}

export const BRN_CALENDAR_ISO_WEEK_RULES: BrnCalendarWeekRules = { weekStartsOn: 1, firstWeekContainsDate: 4 };

export interface BrnCalendarWeekSettings extends BrnCalendarWeekRules {
	readonly ISOWeek: boolean;
}

export function brnCalendarWeekRulesOf(settings: BrnCalendarWeekSettings): BrnCalendarWeekRules {
	return settings.ISOWeek
		? BRN_CALENDAR_ISO_WEEK_RULES
		: { weekStartsOn: settings.weekStartsOn, firstWeekContainsDate: settings.firstWeekContainsDate };
}

const WEEKS_LIMIT = 54;

function firstWeekDate<D>(dates: BrnCalendarDates<D>, date: D, year: number, rules: BrnCalendarWeekRules): D {
	return dates.startOfDay(dates.set(date, { year, month: 0, day: rules.firstWeekContainsDate }));
}

function nextYearDate<D>(dates: BrnCalendarDates<D>, date: D, year: number, rules: BrnCalendarWeekRules): D {
	const wanted = firstWeekDate(dates, date, year + 1, rules);
	if (dates.getYear(wanted) !== year) return wanted;
	const lastMonth = dates.set(dates.startOfMonth(date), { month: brnMonthsInYear(dates, date) - 1 });
	return brnCalendarShiftDays(dates, brnCalendarMonthEnd(dates, lastMonth), rules.firstWeekContainsDate);
}

export function brnCalendarWeekYearStart<D>(
	dates: BrnCalendarDates<D>,
	date: D,
	rules: BrnCalendarWeekRules,
): D | null {
	const year = dates.getYear(date);
	const next = brnCalendarWeekStart(dates, nextYearDate(dates, date, year, rules), rules.weekStartsOn);
	if (brnCalendarCompareDays(dates, date, next) >= 0) return next;
	const current = brnCalendarWeekStart(dates, firstWeekDate(dates, date, year, rules), rules.weekStartsOn);
	if (brnCalendarCompareDays(dates, date, current) >= 0) return current;
	const previous = firstWeekDate(dates, date, year - 1, rules);
	return dates.getYear(previous) === year ? null : brnCalendarWeekStart(dates, previous, rules.weekStartsOn);
}

export function brnCalendarWeekNumber<D>(
	dates: BrnCalendarDates<D>,
	date: D,
	rules: BrnCalendarWeekRules,
): number | null {
	const first = brnCalendarWeekYearStart(dates, date, rules);
	const start = brnCalendarWeekStart(dates, dates.startOfDay(date), rules.weekStartsOn);
	if (first === null) return null;
	const weeks = Array.from({ length: WEEKS_LIMIT }, (_, index) => index);
	const passed = weeks.find(
		(index) =>
			brnCalendarCompareDays(dates, brnCalendarShiftDays(dates, first, index * BRN_CALENDAR_DAYS_PER_WEEK), start) >= 0,
	);
	return (passed ?? 0) + 1;
}
