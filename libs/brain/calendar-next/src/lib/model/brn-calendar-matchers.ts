import {
	type BrnCalendarDates,
	brnCalendarCompareDays,
	brnCalendarSameDay,
	brnCalendarShiftDays,
} from './brn-calendar-dates';

export interface BrnCalendarDateRange<D> {
	readonly from: D | null | undefined;
	readonly to?: D | null | undefined;
}

export interface BrnCalendarDateSpan<D> {
	readonly from: D;
	readonly to: D;
}

export interface BrnCalendarDateBefore<D> {
	readonly before: D;
}

export interface BrnCalendarDateAfter<D> {
	readonly after: D;
}

export interface BrnCalendarDateInterval<D> {
	readonly before: D;
	readonly after: D;
}

export interface BrnCalendarDayOfWeek {
	readonly dayOfWeek: number | readonly number[];
}

export type BrnCalendarMatcher<D> =
	| boolean
	| ((date: D) => boolean)
	| D
	| readonly D[]
	| BrnCalendarDateRange<D>
	| BrnCalendarDateBefore<D>
	| BrnCalendarDateAfter<D>
	| BrnCalendarDateInterval<D>
	| BrnCalendarDayOfWeek;

export type BrnCalendarMatchers<D> = BrnCalendarMatcher<D> | readonly BrnCalendarMatcher<D>[];

export type BrnCalendarSortedMatcher<D> =
	| { readonly kind: 'boolean'; readonly value: boolean }
	| { readonly kind: 'function'; readonly test: (date: D) => boolean }
	| { readonly kind: 'range'; readonly range: BrnCalendarDateRange<D> }
	| { readonly kind: 'day-of-week'; readonly days: readonly number[] }
	| { readonly kind: 'interval'; readonly before: D; readonly after: D }
	| { readonly kind: 'after'; readonly after: D }
	| { readonly kind: 'before'; readonly before: D }
	| { readonly kind: 'date'; readonly date: D };

const SPAN_LIMIT = 3660;
const DAYS_PER_WEEK = 7;

function keyed(matcher: unknown, key: string): boolean {
	return typeof matcher === 'object' && matcher !== null && key in matcher;
}

function isTest<D>(matcher: BrnCalendarMatcher<D>): matcher is (date: D) => boolean {
	return typeof matcher === 'function';
}

function isRange<D>(matcher: BrnCalendarMatcher<D>): matcher is BrnCalendarDateRange<D> {
	return keyed(matcher, 'from');
}

function isDayOfWeek<D>(matcher: BrnCalendarMatcher<D>): matcher is BrnCalendarDayOfWeek {
	return keyed(matcher, 'dayOfWeek');
}

function isInterval<D>(matcher: BrnCalendarMatcher<D>): matcher is BrnCalendarDateInterval<D> {
	return keyed(matcher, 'before') && keyed(matcher, 'after');
}

function isAfter<D>(matcher: BrnCalendarMatcher<D>): matcher is BrnCalendarDateAfter<D> {
	return keyed(matcher, 'after');
}

function isBefore<D>(matcher: BrnCalendarMatcher<D>): matcher is BrnCalendarDateBefore<D> {
	return keyed(matcher, 'before');
}

export function brnCalendarSortedMatcher<D>(matcher: BrnCalendarMatcher<D>): BrnCalendarSortedMatcher<D> {
	if (typeof matcher === 'boolean') return { kind: 'boolean', value: matcher };
	if (isTest(matcher)) return { kind: 'function', test: matcher };
	if (isRange(matcher)) return { kind: 'range', range: matcher };
	if (isDayOfWeek(matcher)) {
		const { dayOfWeek } = matcher;
		return { kind: 'day-of-week', days: typeof dayOfWeek === 'number' ? [dayOfWeek] : dayOfWeek };
	}
	if (isInterval(matcher)) return { kind: 'interval', before: matcher.before, after: matcher.after };
	if (isAfter(matcher)) return { kind: 'after', after: matcher.after };
	if (isBefore(matcher)) return { kind: 'before', before: matcher.before };
	return { kind: 'date', date: matcher as D };
}

export function brnCalendarMatcherList<D>(matchers: BrnCalendarMatchers<D>): readonly BrnCalendarMatcher<D>[] {
	return Array.isArray(matchers) ? matchers : [matchers as BrnCalendarMatcher<D>];
}

export function brnCalendarRangeIncludesDate<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarDateRange<D>,
	date: D,
	excludeEnds: boolean,
): boolean {
	const from = range.from ?? null;
	const to = range.to ?? null;
	if (from !== null && to !== null) {
		const inverted = brnCalendarCompareDays(dates, to, from) < 0;
		const first = inverted ? to : from;
		const last = inverted ? from : to;
		const afterFirst = brnCalendarCompareDays(dates, date, first);
		const beforeLast = brnCalendarCompareDays(dates, last, date);
		return excludeEnds ? afterFirst > 0 && beforeLast > 0 : afterFirst >= 0 && beforeLast >= 0;
	}
	if (excludeEnds) return false;
	if (to !== null) return brnCalendarSameDay(dates, to, date);
	return from !== null && brnCalendarSameDay(dates, from, date);
}

function closed<D>(dates: BrnCalendarDates<D>, before: D, after: D): boolean {
	return brnCalendarCompareDays(dates, before, after) > 0;
}

function matchesOne<D>(dates: BrnCalendarDates<D>, date: D, matcher: BrnCalendarMatcher<D>): boolean {
	const kind = brnCalendarSortedMatcher(matcher);
	switch (kind.kind) {
		case 'boolean': {
			return kind.value;
		}
		case 'function': {
			return kind.test(date);
		}
		case 'date': {
			return brnCalendarSameDay(dates, date, kind.date);
		}
		case 'range': {
			return brnCalendarRangeIncludesDate(dates, kind.range, date, false);
		}
		case 'day-of-week': {
			return kind.days.includes(dates.getDay(date));
		}
		case 'interval': {
			const early = brnCalendarCompareDays(dates, date, kind.before) < 0;
			const late = brnCalendarCompareDays(dates, date, kind.after) > 0;
			return closed(dates, kind.before, kind.after) ? early && late : early || late;
		}
		case 'after': {
			return brnCalendarCompareDays(dates, date, kind.after) > 0;
		}
		case 'before': {
			return brnCalendarCompareDays(dates, date, kind.before) < 0;
		}
	}
}

export function brnCalendarDateMatches<D>(
	dates: BrnCalendarDates<D>,
	date: D,
	matchers: BrnCalendarMatchers<D>,
): boolean {
	return brnCalendarMatcherList(matchers).some((matcher) =>
		Array.isArray(matcher)
			? brnCalendarDateMatches(dates, date, matcher as readonly BrnCalendarMatcher<D>[])
			: matchesOne(dates, date, matcher),
	);
}

export function brnCalendarRangeOverlaps<D>(
	dates: BrnCalendarDates<D>,
	left: BrnCalendarDateSpan<D>,
	right: BrnCalendarDateSpan<D>,
): boolean {
	return (
		brnCalendarRangeIncludesDate(dates, left, right.from, false) ||
		brnCalendarRangeIncludesDate(dates, left, right.to, false) ||
		brnCalendarRangeIncludesDate(dates, right, left.from, false) ||
		brnCalendarRangeIncludesDate(dates, right, left.to, false)
	);
}

function someDay<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarDateSpan<D>,
	limit: number,
	test: (date: D) => boolean,
): boolean {
	for (
		let count = 0, date = dates.startOfDay(range.from);
		count < limit && brnCalendarCompareDays(dates, date, range.to) <= 0;
		count++, date = brnCalendarShiftDays(dates, date, 1)
	) {
		if (test(date)) return true;
	}
	return false;
}

export function brnCalendarRangeContainsDayOfWeek<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarDateSpan<D>,
	dayOfWeek: number | readonly number[],
): boolean {
	const days = typeof dayOfWeek === 'number' ? [dayOfWeek] : dayOfWeek;
	return someDay(dates, range, DAYS_PER_WEEK, (date) => days.includes(dates.getDay(date)));
}

function containsOne<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarDateSpan<D>,
	matcher: BrnCalendarMatcher<D>,
): boolean {
	const kind = brnCalendarSortedMatcher(matcher);
	switch (kind.kind) {
		case 'boolean': {
			return kind.value;
		}
		case 'function': {
			return someDay(dates, range, SPAN_LIMIT, kind.test);
		}
		case 'date': {
			return brnCalendarRangeIncludesDate(dates, range, kind.date, false);
		}
		case 'range': {
			const from = kind.range.from ?? null;
			const to = kind.range.to ?? null;
			return from !== null && to !== null && brnCalendarRangeOverlaps(dates, range, { from, to });
		}
		case 'day-of-week': {
			return brnCalendarRangeContainsDayOfWeek(dates, range, kind.days);
		}
		case 'interval': {
			if (closed(dates, kind.before, kind.after)) {
				return brnCalendarRangeOverlaps(dates, range, {
					from: brnCalendarShiftDays(dates, kind.after, 1),
					to: brnCalendarShiftDays(dates, kind.before, -1),
				});
			}
			return matchesOne(dates, range.from, matcher) || matchesOne(dates, range.to, matcher);
		}
		case 'after':
		case 'before': {
			return matchesOne(dates, range.from, matcher) || matchesOne(dates, range.to, matcher);
		}
	}
}

export function brnCalendarRangeContainsMatchers<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarDateSpan<D>,
	matchers: BrnCalendarMatchers<D>,
): boolean {
	return brnCalendarMatcherList(matchers).some((matcher) =>
		Array.isArray(matcher)
			? brnCalendarRangeContainsMatchers(dates, range, matcher as readonly BrnCalendarMatcher<D>[])
			: containsOne(dates, range, matcher),
	);
}
