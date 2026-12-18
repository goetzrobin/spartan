import { type BrnCalendarDates, brnCalendarCompareDays, brnCalendarSameDay } from './brn-calendar-dates';

export interface BrnCalendarRange<D> {
	readonly start: D | null;
	readonly end: D | null;
}

export type BrnCalendarSelection<D> =
	| { readonly mode: 'single'; readonly value: D | null; readonly required: boolean }
	| { readonly mode: 'multiple'; readonly value: readonly D[]; readonly min: number; readonly max: number | null }
	| { readonly mode: 'range'; readonly value: BrnCalendarRange<D> };

export type BrnCalendarMode = BrnCalendarSelection<unknown>['mode'];

export type BrnCalendarValue<D> = D | readonly D[] | BrnCalendarRange<D> | null;

export interface BrnCalendarSelectionRules {
	readonly mode: BrnCalendarMode;
	readonly required: boolean;
	readonly min: number;
	readonly max: number | null;
}

export interface BrnCalendarDaySelection {
	readonly selected: boolean;
	readonly rangeStart: boolean;
	readonly rangeEnd: boolean;
	readonly rangeMiddle: boolean;
}

const UNSELECTED: BrnCalendarDaySelection = { selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: false };
const SELECTED: BrnCalendarDaySelection = { ...UNSELECTED, selected: true };

export const BRN_CALENDAR_EMPTY_RANGE: BrnCalendarRange<never> = { start: null, end: null };

function rangeAfterPress<D>(dates: BrnCalendarDates<D>, range: BrnCalendarRange<D>, date: D): BrnCalendarRange<D> {
	const { start, end } = range;
	if (start === null || end !== null) return { start: date, end: null };
	return brnCalendarCompareDays(dates, date, start) < 0 ? { start: date, end: start } : { start, end: date };
}

export function brnCalendarSelect<D>(
	dates: BrnCalendarDates<D>,
	selection: BrnCalendarSelection<D>,
	date: D,
): BrnCalendarSelection<D> | null {
	switch (selection.mode) {
		case 'single': {
			const same = selection.value !== null && brnCalendarSameDay(dates, selection.value, date);
			if (same && selection.required) return null;
			return { ...selection, value: same ? null : date };
		}
		case 'multiple': {
			const kept = selection.value.filter((entry) => !brnCalendarSameDay(dates, entry, date));
			if (kept.length < selection.value.length) {
				return kept.length < selection.min ? null : { ...selection, value: kept };
			}
			if (selection.max !== null && selection.value.length >= selection.max) return null;
			return { ...selection, value: [...selection.value, date] };
		}
		case 'range': {
			return { ...selection, value: rangeAfterPress(dates, selection.value, date) };
		}
	}
}

export function brnCalendarSelectionAnchor<D>(selection: BrnCalendarSelection<D>): D | null {
	switch (selection.mode) {
		case 'single': {
			return selection.value;
		}
		case 'multiple': {
			return selection.value[0] ?? null;
		}
		case 'range': {
			return selection.value.start ?? selection.value.end;
		}
	}
}

export function brnCalendarDaySelection<D>(
	dates: BrnCalendarDates<D>,
	selection: BrnCalendarSelection<D>,
	date: D,
): BrnCalendarDaySelection {
	switch (selection.mode) {
		case 'single': {
			return selection.value !== null && brnCalendarSameDay(dates, selection.value, date) ? SELECTED : UNSELECTED;
		}
		case 'multiple': {
			return selection.value.some((entry) => brnCalendarSameDay(dates, entry, date)) ? SELECTED : UNSELECTED;
		}
		case 'range': {
			const { start, end } = selection.value;
			const rangeStart = start !== null && brnCalendarSameDay(dates, start, date);
			const rangeEnd = end !== null && brnCalendarSameDay(dates, end, date);
			const rangeMiddle =
				start !== null &&
				end !== null &&
				brnCalendarCompareDays(dates, date, start) > 0 &&
				brnCalendarCompareDays(dates, date, end) < 0;
			return { selected: rangeStart || rangeEnd, rangeStart, rangeEnd, rangeMiddle };
		}
	}
}

function isRange<D>(value: BrnCalendarValue<D>): value is BrnCalendarRange<D> {
	return typeof value === 'object' && value !== null && !Array.isArray(value) && 'start' in value && 'end' in value;
}

function isList<D>(value: BrnCalendarValue<D>): value is readonly D[] {
	return Array.isArray(value);
}

export function brnCalendarSelectionOf<D>(
	rules: BrnCalendarSelectionRules,
	value: BrnCalendarValue<D>,
): BrnCalendarSelection<D> {
	switch (rules.mode) {
		case 'single': {
			return { mode: 'single', value: isList(value) || isRange(value) ? null : value, required: rules.required };
		}
		case 'multiple': {
			return { mode: 'multiple', value: isList(value) ? value : [], min: rules.min, max: rules.max };
		}
		case 'range': {
			return { mode: 'range', value: isRange(value) ? value : BRN_CALENDAR_EMPTY_RANGE };
		}
	}
}

export function brnCalendarValueFilled<D>(value: BrnCalendarValue<D>): boolean {
	if (isList(value)) return value.length > 0;
	if (isRange(value)) return value.start !== null || value.end !== null;
	return value !== null;
}

function sameOrBothNull<D>(dates: BrnCalendarDates<D>, a: D | null, b: D | null): boolean {
	return a === null || b === null ? a === b : brnCalendarSameDay(dates, a, b);
}

export function brnCalendarValuesEqual<D>(
	dates: BrnCalendarDates<D>,
	a: BrnCalendarValue<D>,
	b: BrnCalendarValue<D>,
): boolean {
	if (isList(a) || isList(b)) {
		return (
			isList(a) &&
			isList(b) &&
			a.length === b.length &&
			a.every((entry, index) => sameOrBothNull(dates, entry, b[index] ?? null))
		);
	}
	if (isRange(a) || isRange(b)) {
		return isRange(a) && isRange(b) && sameOrBothNull(dates, a.start, b.start) && sameOrBothNull(dates, a.end, b.end);
	}
	return sameOrBothNull(dates, a, b);
}
