import type { BrnCalendarLimits } from './brn-calendar-availability';
import { brnCalendarCompareDays, brnCalendarSameDay, brnCalendarShiftDays } from './brn-calendar-dates';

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
}

export interface BrnCalendarRangeMarks {
	readonly selected: boolean;
	readonly rangeStart: boolean;
	readonly rangeEnd: boolean;
	readonly rangeMiddle: boolean;
}

const UNMARKED: BrnCalendarRangeMarks = { selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: false };
const SPAN_LIMIT = 3660;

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

function holdsDisabledDay<D>(limits: BrnCalendarLimits<D>, start: D, end: D): boolean {
	const { dates } = limits;
	for (
		let count = 0, date = dates.startOfDay(start);
		count < SPAN_LIMIT && brnCalendarCompareDays(dates, date, end) <= 0;
		count++, date = brnCalendarShiftDays(dates, date, 1)
	) {
		if (limits.isDateDisabled(date)) return true;
	}
	return false;
}

function spanAllowed<D>(limits: BrnCalendarLimits<D>, rules: BrnCalendarRangeRules, start: D, end: D): boolean {
	const { dates } = limits;
	const tooLong =
		rules.max !== null && brnCalendarCompareDays(dates, end, brnCalendarShiftDays(dates, start, rules.max)) > 0;
	const tooShort = brnCalendarCompareDays(dates, end, brnCalendarShiftDays(dates, start, rules.min)) < 0;
	return !tooLong && !tooShort && !(rules.excludeDisabled && holdsDisabledDay(limits, start, end));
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
			return { kind: 'started', start: date };
		}
		case 'started': {
			const order = brnCalendarCompareDays(dates, date, range.start);
			if (order === 0) {
				if (rules.min <= 0) return { kind: 'complete', start: range.start, end: date };
				return rules.required ? null : BRN_CALENDAR_NO_RANGE;
			}
			const span = order < 0 ? { start: date, end: range.start } : { start: range.start, end: date };
			return spanAllowed(limits, rules, span.start, span.end)
				? { kind: 'complete', ...span }
				: { kind: 'started', start: date };
		}
		case 'complete': {
			const onlyDay = brnCalendarSameDay(dates, range.start, date) && brnCalendarSameDay(dates, range.end, date);
			return onlyDay && !rules.required ? BRN_CALENDAR_NO_RANGE : { kind: 'started', start: date };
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
