import {
	type BrnCalendarDates,
	brnCalendarCompareDays,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarShiftDays,
} from './brn-calendar-dates';

export interface BrnCalendarLimits<D> {
	readonly dates: BrnCalendarDates<D>;
	readonly min: D | null;
	readonly max: D | null;
	readonly isDateDisabled: (date: D) => boolean;
}

export type BrnCalendarSearchStep = 1 | -1;

const SEARCH_LIMIT = 3660;
const MONTH_LIMIT = 62;

export function brnCalendarBeforeMin<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return limits.min !== null && brnCalendarCompareDays(limits.dates, date, limits.min) < 0;
}

export function brnCalendarAfterMax<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return limits.max !== null && brnCalendarCompareDays(limits.dates, date, limits.max) > 0;
}

export function brnCalendarUnavailable<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return brnCalendarBeforeMin(limits, date) || brnCalendarAfterMax(limits, date) || limits.isDateDisabled(date);
}

export function brnCalendarFindEnabled<D>(
	limits: BrnCalendarLimits<D>,
	start: D,
	step: BrnCalendarSearchStep,
): D | null {
	const first = limits.dates.startOfDay(start);
	for (
		let count = 0, date = first;
		count < SEARCH_LIMIT;
		count++, date = brnCalendarShiftDays(limits.dates, date, step)
	) {
		const beforeMin = brnCalendarBeforeMin(limits, date);
		const afterMax = brnCalendarAfterMax(limits, date);
		if ((beforeMin && step === -1) || (afterMax && step === 1)) return null;
		if (!beforeMin && !afterMax && !limits.isDateDisabled(date)) return date;
	}
	return null;
}

export function brnCalendarNearestEnabledInMonth<D>(limits: BrnCalendarLimits<D>, month: D, day: number): D | null {
	const { dates } = limits;
	const end = brnCalendarMonthEnd(dates, month);
	const found: { date: D; distance: number }[] = [];
	for (
		let count = 0, date = brnCalendarMonthStart(dates, month);
		count < MONTH_LIMIT && dates.compare(date, end) <= 0;
		count++, date = brnCalendarShiftDays(dates, date, 1)
	) {
		if (!brnCalendarUnavailable(limits, date)) found.push({ date, distance: Math.abs(dates.getDate(date) - day) });
	}
	return (
		found.reduce<{ date: D; distance: number } | null>(
			(best, entry) => (best === null || entry.distance < best.distance ? entry : best),
			null,
		)?.date ?? null
	);
}

export function brnCalendarSettle<D>(limits: BrnCalendarLimits<D>, date: D): D {
	const day = limits.dates.startOfDay(date);
	if (!brnCalendarUnavailable(limits, day)) return day;
	return brnCalendarFindEnabled(limits, day, 1) ?? brnCalendarFindEnabled(limits, day, -1) ?? day;
}

export function brnCalendarResolve<D>(limits: BrnCalendarLimits<D>, target: D, step: BrnCalendarSearchStep): D | null {
	const day = limits.dates.startOfDay(target);
	if (limits.min !== null && brnCalendarBeforeMin(limits, day)) return brnCalendarFindEnabled(limits, limits.min, 1);
	if (limits.max !== null && brnCalendarAfterMax(limits, day)) return brnCalendarFindEnabled(limits, limits.max, -1);
	return brnCalendarFindEnabled(limits, day, step);
}

export function brnCalendarWithin<D>(limits: BrnCalendarLimits<D>, first: D, last: D): BrnCalendarLimits<D> {
	const { dates } = limits;
	return {
		...limits,
		min: limits.min !== null && brnCalendarCompareDays(dates, limits.min, first) > 0 ? limits.min : first,
		max: limits.max !== null && brnCalendarCompareDays(dates, limits.max, last) < 0 ? limits.max : last,
	};
}
