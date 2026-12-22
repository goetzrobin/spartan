import { brnSupportedDates } from '@spartan-ng/brain/core/pure';
import type { BrnSupportedDates } from '@spartan-ng/brain/date-time';
import {
	brnCalendarCompareDays,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarShiftDays,
	type BrnCalendarDates,
} from './brn-calendar-dates';
import { brnCalendarDateMatches, type BrnCalendarMatchers } from './brn-calendar-matchers';

export interface BrnCalendarLimits<D> {
	readonly dates: BrnCalendarDates<D>;
	readonly min: D | null;
	readonly max: D | null;
	readonly navStart: D | null;
	readonly navEnd: D | null;
	readonly supported: BrnSupportedDates<D> | null;
	readonly dateDisabled: BrnCalendarMatchers<D>;
	readonly dateHidden: BrnCalendarMatchers<D>;
}

export interface BrnCalendarNavMonths<D> {
	readonly navStart: D | null;
	readonly navEnd: D | null;
}

function supportedDate<D>(dates: BrnCalendarDates<D>, { first, last }: BrnSupportedDates<D>, date: D): D {
	if (brnCalendarCompareDays(dates, date, first) < 0) return first;
	return brnCalendarCompareDays(dates, date, last) > 0 ? last : date;
}

export function brnCalendarNavMonths<D>(
	dates: BrnCalendarDates<D>,
	startMonth: D | null,
	endMonth: D | null,
	supported: BrnSupportedDates<D> | null = brnSupportedDates(dates),
): BrnCalendarNavMonths<D> {
	const start = startMonth === null ? null : brnCalendarMonthStart(dates, startMonth);
	const end = endMonth === null ? null : brnCalendarMonthEnd(dates, endMonth);
	if (supported === null) return { navStart: start, navEnd: end };
	const first = supportedDate(dates, supported, startMonth ?? supported.first);
	const last = supportedDate(dates, supported, endMonth ?? supported.last);
	return {
		navStart: supportedDate(dates, supported, brnCalendarMonthStart(dates, first)),
		navEnd: supportedDate(dates, supported, brnCalendarMonthEnd(dates, last)),
	};
}

export function brnCalendarReachOf<D>(
	dates: BrnCalendarDates<D>,
	startMonth: D | null,
	endMonth: D | null,
): Pick<BrnCalendarLimits<D>, 'navStart' | 'navEnd' | 'supported'> {
	const supported = brnSupportedDates(dates);
	return { supported, ...brnCalendarNavMonths(dates, startMonth, endMonth, supported) };
}

export function brnCalendarNearestSupported<D>(
	{ dates, supported }: Pick<BrnCalendarLimits<D>, 'dates' | 'supported'>,
	date: D,
): D {
	return supported === null ? date : supportedDate(dates, supported, date);
}

export function brnCalendarSupports<D>(limits: Pick<BrnCalendarLimits<D>, 'dates' | 'supported'>, date: D): boolean {
	return limits.supported === null || brnCalendarSameDay(limits.dates, brnCalendarNearestSupported(limits, date), date);
}

export function brnCalendarDayKey<D>(limits: Pick<BrnCalendarLimits<D>, 'dates' | 'supported'>, date: D): string {
	const { dates } = limits;
	if (!brnCalendarSupports(limits, date)) return `beyond-${dates.getTime(dates.startOfDay(date))}`;
	return `${dates.getYear(date)}-${dates.getMonth(date)}-${dates.getDate(date)}`;
}

export function brnCalendarEarliest<D>(limits: BrnCalendarLimits<D>): D | null {
	const { dates, min, navStart } = limits;
	if (min === null || navStart === null) return min ?? navStart;
	return brnCalendarCompareDays(dates, min, navStart) < 0 ? navStart : min;
}

export function brnCalendarLatest<D>(limits: BrnCalendarLimits<D>): D | null {
	const { dates, max, navEnd } = limits;
	if (max === null || navEnd === null) return max ?? navEnd;
	return brnCalendarCompareDays(dates, max, navEnd) > 0 ? navEnd : max;
}

export function brnCalendarBeforeNavStart<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return limits.navStart !== null && brnCalendarCompareDays(limits.dates, date, limits.navStart) < 0;
}

export function brnCalendarAfterNavEnd<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return limits.navEnd !== null && brnCalendarCompareDays(limits.dates, date, limits.navEnd) > 0;
}

export function brnCalendarOutsideMinMax<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	const { dates, min, max } = limits;
	return (
		(min !== null && brnCalendarCompareDays(dates, date, min) < 0) ||
		(max !== null && brnCalendarCompareDays(dates, date, max) > 0)
	);
}

export type BrnCalendarSearchStep = 1 | -1;

const SEARCH_LIMIT = 3660;
const MONTH_LIMIT = 62;

export function brnCalendarBeforeMin<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	const earliest = brnCalendarEarliest(limits);
	return earliest !== null && brnCalendarCompareDays(limits.dates, date, earliest) < 0;
}

export function brnCalendarAfterMax<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	const latest = brnCalendarLatest(limits);
	return latest !== null && brnCalendarCompareDays(limits.dates, date, latest) > 0;
}

export function brnCalendarClosedDay<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return (
		brnCalendarDateMatches(limits.dates, date, limits.dateDisabled) ||
		brnCalendarDateMatches(limits.dates, date, limits.dateHidden)
	);
}

export function brnCalendarUnavailable<D>(limits: BrnCalendarLimits<D>, date: D): boolean {
	return brnCalendarBeforeMin(limits, date) || brnCalendarAfterMax(limits, date) || brnCalendarClosedDay(limits, date);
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
		if (!beforeMin && !afterMax && !brnCalendarClosedDay(limits, date)) return date;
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
	return brnCalendarResolve(limits, day, 1) ?? brnCalendarResolve(limits, day, -1) ?? day;
}

export function brnCalendarResolve<D>(limits: BrnCalendarLimits<D>, target: D, step: BrnCalendarSearchStep): D | null {
	const day = limits.dates.startOfDay(target);
	const earliest = brnCalendarEarliest(limits);
	const latest = brnCalendarLatest(limits);
	if (earliest !== null && brnCalendarBeforeMin(limits, day)) return brnCalendarFindEnabled(limits, earliest, 1);
	if (latest !== null && brnCalendarAfterMax(limits, day)) return brnCalendarFindEnabled(limits, latest, -1);
	return brnCalendarFindEnabled(limits, day, step);
}

export function brnCalendarWithin<D>(limits: BrnCalendarLimits<D>, first: D, last: D): BrnCalendarLimits<D> {
	const { dates } = limits;
	const earliest = brnCalendarEarliest(limits);
	const latest = brnCalendarLatest(limits);
	return {
		...limits,
		min: earliest !== null && brnCalendarCompareDays(dates, earliest, first) > 0 ? earliest : first,
		max: latest !== null && brnCalendarCompareDays(dates, latest, last) < 0 ? latest : last,
	};
}
