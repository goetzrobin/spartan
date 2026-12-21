import type { BrnCalendarLimits } from './brn-calendar-availability';
import { brnCalendarCompareDays, brnCalendarSameDay, brnCalendarShiftDays } from './brn-calendar-dates';
import { brnCalendarRangeContainsMatchers } from './brn-calendar-matchers';

export interface BrnCalendarRange<D> {
	readonly start: D | null;
	readonly end: D | null;
}

export type BrnCalendarRangeSelection<D> =
	| { readonly kind: 'empty' }
	| { readonly kind: 'started'; readonly start: D }
	| { readonly kind: 'complete'; readonly start: D; readonly end: D };

export interface BrnCalendarRangeRules {
	readonly required: boolean;
	readonly min: number;
	readonly max: number | null;
	readonly excludeDisabled: boolean;
	readonly resetOnSelect: boolean;
}

export interface BrnCalendarRangeMarks {
	readonly selected: boolean;
	readonly rangeStart: boolean;
	readonly rangeEnd: boolean;
	readonly rangeMiddle: boolean;
}

const UNMARKED: BrnCalendarRangeMarks = { selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: false };

export const BRN_CALENDAR_EMPTY_RANGE: BrnCalendarRange<never> = { start: null, end: null };

export const BRN_CALENDAR_NO_RANGE: BrnCalendarRangeSelection<never> = { kind: 'empty' };

export function brnCalendarRangeSelectionOf<D>(range: BrnCalendarRange<D>): BrnCalendarRangeSelection<D> {
	const { start, end } = range;
	if (start === null) return end === null ? BRN_CALENDAR_NO_RANGE : { kind: 'complete', start: end, end };
	return end === null ? { kind: 'started', start } : { kind: 'complete', start, end };
}

export function brnCalendarRangeOf<D>(range: BrnCalendarRangeSelection<D>): BrnCalendarRange<D> {
	switch (range.kind) {
		case 'empty': {
			return BRN_CALENDAR_EMPTY_RANGE;
		}
		case 'started': {
			return { start: range.start, end: null };
		}
		case 'complete': {
			return { start: range.start, end: range.end };
		}
	}
}

function spanAllowed<D>(limits: BrnCalendarLimits<D>, rules: BrnCalendarRangeRules, start: D, end: D): boolean {
	const { dates } = limits;
	const tooLong =
		rules.max !== null && brnCalendarCompareDays(dates, end, brnCalendarShiftDays(dates, start, rules.max)) > 0;
	const tooShort = brnCalendarCompareDays(dates, end, brnCalendarShiftDays(dates, start, rules.min)) < 0;
	return (
		!tooLong &&
		!tooShort &&
		!(rules.excludeDisabled && brnCalendarRangeContainsMatchers(dates, { from: start, to: end }, limits.dateDisabled))
	);
}

function spanOrStart<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	span: { readonly start: D; readonly end: D },
	date: D,
): BrnCalendarRangeSelection<D> {
	return spanAllowed(limits, rules, span.start, span.end)
		? { kind: 'complete', ...span }
		: { kind: 'started', start: date };
}

function rangeExtended<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	range: Extract<BrnCalendarRangeSelection<D>, { kind: 'complete' }>,
	date: D,
): BrnCalendarRangeSelection<D> {
	const { dates } = limits;
	const { start, end } = range;
	if (brnCalendarSameDay(dates, start, date)) return spanOrStart(limits, rules, { start, end: date }, start);
	if (brnCalendarSameDay(dates, end, date)) return spanOrStart(limits, rules, { start: date, end: date }, date);
	const earlier = brnCalendarCompareDays(dates, date, start) < 0;
	return spanOrStart(limits, rules, earlier ? { start: date, end } : { start, end: date }, date);
}

export function brnCalendarRangeAfterPress<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	range: BrnCalendarRangeSelection<D>,
	date: D,
): BrnCalendarRangeSelection<D> | null {
	const { dates } = limits;
	switch (range.kind) {
		case 'empty': {
			return rules.resetOnSelect
				? { kind: 'started', start: date }
				: spanOrStart(limits, rules, { start: date, end: date }, date);
		}
		case 'started': {
			const order = brnCalendarCompareDays(dates, date, range.start);
			if (order === 0) {
				if (rules.min <= 0) return { kind: 'complete', start: range.start, end: date };
				return rules.required ? null : BRN_CALENDAR_NO_RANGE;
			}
			const span = order < 0 ? { start: date, end: range.start } : { start: range.start, end: date };
			return spanOrStart(limits, rules, span, date);
		}
		case 'complete': {
			const onlyDay = brnCalendarSameDay(dates, range.start, date) && brnCalendarSameDay(dates, range.end, date);
			if (onlyDay && !rules.required) return BRN_CALENDAR_NO_RANGE;
			if (rules.resetOnSelect) return { kind: 'started', start: date };
			return onlyDay ? null : rangeExtended(limits, rules, range, date);
		}
	}
}

export function brnCalendarRangeTimeSource<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	range: BrnCalendarRangeSelection<D>,
	date: D,
): D | null {
	const { dates } = limits;
	switch (range.kind) {
		case 'empty': {
			return null;
		}
		case 'started': {
			return range.start;
		}
		case 'complete': {
			const next = brnCalendarRangeAfterPress(limits, rules, range, date);
			if (next?.kind !== 'complete') return range.start;
			const kept = brnCalendarSameDay(dates, next.start, next.end)
				? brnCalendarSameDay(dates, range.end, date)
				: !brnCalendarSameDay(dates, next.start, date);
			return kept ? range.end : range.start;
		}
	}
}

export function brnCalendarRangeAnchor<D>(range: BrnCalendarRangeSelection<D>): D | null {
	switch (range.kind) {
		case 'empty': {
			return null;
		}
		case 'started':
		case 'complete': {
			return range.start;
		}
	}
}

export function brnCalendarRangeMarks<D>(
	limits: Pick<BrnCalendarLimits<D>, 'dates'>,
	range: BrnCalendarRangeSelection<D>,
	date: D,
): BrnCalendarRangeMarks {
	const { dates } = limits;
	switch (range.kind) {
		case 'empty': {
			return UNMARKED;
		}
		case 'started': {
			const rangeStart = brnCalendarSameDay(dates, range.start, date);
			return { ...UNMARKED, selected: rangeStart, rangeStart };
		}
		case 'complete': {
			const rangeStart = brnCalendarSameDay(dates, range.start, date);
			const rangeEnd = brnCalendarSameDay(dates, range.end, date);
			const rangeMiddle =
				brnCalendarCompareDays(dates, date, range.start) > 0 && brnCalendarCompareDays(dates, date, range.end) < 0;
			return { selected: rangeStart || rangeEnd, rangeStart, rangeEnd, rangeMiddle };
		}
	}
}
