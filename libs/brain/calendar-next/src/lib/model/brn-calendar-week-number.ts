import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	type BrnCalendarDates,
	brnCalendarCompareDays,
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

function firstWeekStart<D>(dates: BrnCalendarDates<D>, date: D, year: number, rules: BrnCalendarWeekRules): D {
	const anchor = dates.startOfDay(dates.set(date, { year, month: 0, day: rules.firstWeekContainsDate }));
	return brnCalendarWeekStart(dates, anchor, rules.weekStartsOn);
}

export function brnCalendarWeekYearStart<D>(dates: BrnCalendarDates<D>, date: D, rules: BrnCalendarWeekRules): D {
	const year = dates.getYear(date);
	const next = firstWeekStart(dates, date, year + 1, rules);
	if (brnCalendarCompareDays(dates, date, next) >= 0) return next;
	const current = firstWeekStart(dates, date, year, rules);
	return brnCalendarCompareDays(dates, date, current) >= 0 ? current : firstWeekStart(dates, date, year - 1, rules);
}

export function brnCalendarWeekNumber<D>(dates: BrnCalendarDates<D>, date: D, rules: BrnCalendarWeekRules): number {
	const first = brnCalendarWeekYearStart(dates, date, rules);
	const start = brnCalendarWeekStart(dates, dates.startOfDay(date), rules.weekStartsOn);
	const weeks = Array.from({ length: WEEKS_LIMIT }, (_, index) => index);
	const passed = weeks.find(
		(index) =>
			brnCalendarCompareDays(dates, brnCalendarShiftDays(dates, first, index * BRN_CALENDAR_DAYS_PER_WEEK), start) >= 0,
	);
	return (passed ?? 0) + 1;
}
