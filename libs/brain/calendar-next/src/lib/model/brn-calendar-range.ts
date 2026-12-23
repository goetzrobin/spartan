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

export function brnCalendarSpanAllowed<D>(
	limits: BrnCalendarLimits<D>,
	rules: Pick<BrnCalendarRangeRules, 'min' | 'max' | 'excludeDisabled'>,
	start: D,
	end: D,
): boolean {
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

export type BrnCalendarPickedDate<D> = (replaced: D | null) => D;

export type BrnCalendarRangePress<D> =
	| { readonly kind: 'clear' }
	| { readonly kind: 'keep' }
	| { readonly kind: 'restart'; readonly replaced: D | null }
	| { readonly kind: 'pick-one-day' }
	| { readonly kind: 'move-start'; readonly end: D; readonly replaced: D }
	| { readonly kind: 'move-end'; readonly start: D; readonly replaced: D }
	| { readonly kind: 'collapse'; readonly onto: D }
	| { readonly kind: 'reopen'; readonly from: D };

function movedPress<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	range: { readonly start: D; readonly end: D },
	date: D,
): BrnCalendarRangePress<D> {
	const { start, end } = range;
	if (brnCalendarCompareDays(limits.dates, date, start) < 0) {
		return brnCalendarSpanAllowed(limits, rules, date, end)
			? { kind: 'move-start', end, replaced: start }
			: { kind: 'restart', replaced: start };
	}
	return brnCalendarSpanAllowed(limits, rules, start, date)
		? { kind: 'move-end', start, replaced: end }
		: { kind: 'restart', replaced: start };
}

function collapsedPress<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	kept: D,
): BrnCalendarRangePress<D> {
	return brnCalendarSpanAllowed(limits, rules, kept, kept)
		? { kind: 'collapse', onto: kept }
		: { kind: 'reopen', from: kept };
}

export function brnCalendarRangePressOf<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	range: BrnCalendarRangeSelection<D>,
	date: D,
): BrnCalendarRangePress<D> {
	const { dates } = limits;
	switch (range.kind) {
		case 'empty': {
			return rules.resetOnSelect || !brnCalendarSpanAllowed(limits, rules, date, date)
				? { kind: 'restart', replaced: null }
				: { kind: 'pick-one-day' };
		}
		case 'started': {
			const { start } = range;
			if (!brnCalendarSameDay(dates, start, date)) return movedPress(limits, rules, { start, end: start }, date);
			if (rules.min <= 0) return { kind: 'collapse', onto: start };
			return { kind: rules.required ? 'keep' : 'clear' };
		}
		case 'complete': {
			const { start, end } = range;
			const onStart = brnCalendarSameDay(dates, start, date);
			const onEnd = brnCalendarSameDay(dates, end, date);
			if (onStart && onEnd && !rules.required) return { kind: 'clear' };
			if (rules.resetOnSelect) return { kind: 'restart', replaced: start };
			if (onStart && onEnd) return { kind: 'keep' };
			if (onStart) return collapsedPress(limits, rules, start);
			if (onEnd) return collapsedPress(limits, rules, end);
			return movedPress(limits, rules, { start, end }, date);
		}
	}
}

function replacedBy<D>(press: BrnCalendarRangePress<D>): D | null {
	switch (press.kind) {
		case 'restart':
		case 'move-start':
		case 'move-end': {
			return press.replaced;
		}
		case 'clear':
		case 'keep':
		case 'pick-one-day':
		case 'collapse':
		case 'reopen': {
			return null;
		}
	}
}

export function brnCalendarRangeAfterPress<D>(
	limits: BrnCalendarLimits<D>,
	rules: BrnCalendarRangeRules,
	range: BrnCalendarRangeSelection<D>,
	pressed: D,
	picked: BrnCalendarPickedDate<D> = () => pressed,
): BrnCalendarRangeSelection<D> | null {
	const press = brnCalendarRangePressOf(limits, rules, range, pressed);
	const date = picked(replacedBy(press));
	switch (press.kind) {
		case 'clear': {
			return BRN_CALENDAR_NO_RANGE;
		}
		case 'keep': {
			return null;
		}
		case 'restart': {
			return { kind: 'started', start: date };
		}
		case 'pick-one-day': {
			return { kind: 'complete', start: date, end: date };
		}
		case 'move-start': {
			return { kind: 'complete', start: date, end: press.end };
		}
		case 'move-end': {
			return { kind: 'complete', start: press.start, end: date };
		}
		case 'collapse': {
			return { kind: 'complete', start: press.onto, end: press.onto };
		}
		case 'reopen': {
			return { kind: 'started', start: press.from };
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
