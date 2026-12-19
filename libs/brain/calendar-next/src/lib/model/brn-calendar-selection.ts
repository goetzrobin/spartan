import {
	type BrnCalendarDates,
	brnCalendarCompareDays,
	brnCalendarIsoDay,
	brnCalendarSameDay,
} from './brn-calendar-dates';

export interface BrnCalendarRange<D> {
	readonly start: D | null;
	readonly end: D | null;
}

export type BrnCalendarRangeSelection<D> =
	| { readonly kind: 'empty' }
	| { readonly kind: 'started'; readonly start: D }
	| { readonly kind: 'complete'; readonly start: D; readonly end: D };

export type BrnCalendarSelection<D> =
	| { readonly mode: 'single'; readonly value: D | null; readonly required: boolean }
	| { readonly mode: 'multiple'; readonly value: readonly D[]; readonly min: number; readonly max: number | null }
	| { readonly mode: 'range'; readonly value: BrnCalendarRangeSelection<D> };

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

const NO_RANGE: BrnCalendarRangeSelection<never> = { kind: 'empty' };

export function brnCalendarRangeSelectionOf<D>(range: BrnCalendarRange<D>): BrnCalendarRangeSelection<D> {
	const { start, end } = range;
	if (start === null) return end === null ? NO_RANGE : { kind: 'complete', start: end, end };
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

function rangeAfterPress<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarRangeSelection<D>,
	date: D,
): BrnCalendarRangeSelection<D> {
	switch (range.kind) {
		case 'empty':
		case 'complete': {
			return { kind: 'started', start: date };
		}
		case 'started': {
			return brnCalendarCompareDays(dates, date, range.start) < 0
				? { kind: 'complete', start: date, end: range.start }
				: { kind: 'complete', start: range.start, end: date };
		}
	}
}

function rangeAnchor<D>(range: BrnCalendarRangeSelection<D>): D | null {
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

function rangeMarks<D>(
	dates: BrnCalendarDates<D>,
	range: BrnCalendarRangeSelection<D>,
	date: D,
): BrnCalendarDaySelection {
	switch (range.kind) {
		case 'empty': {
			return UNSELECTED;
		}
		case 'started': {
			const rangeStart = brnCalendarSameDay(dates, range.start, date);
			return { ...UNSELECTED, selected: rangeStart, rangeStart };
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

export function brnCalendarSelectionValue<D>(selection: BrnCalendarSelection<D>): BrnCalendarValue<D> {
	switch (selection.mode) {
		case 'single':
		case 'multiple': {
			return selection.value;
		}
		case 'range': {
			return brnCalendarRangeOf(selection.value);
		}
	}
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
			return rangeAnchor(selection.value);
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
			return rangeMarks(dates, selection.value, date);
		}
	}
}

export function brnCalendarSubmission<D>(
	dates: BrnCalendarDates<D>,
	selection: BrnCalendarSelection<D>,
): readonly string[] {
	switch (selection.mode) {
		case 'single': {
			return [selection.value === null ? '' : brnCalendarIsoDay(dates, selection.value)];
		}
		case 'multiple': {
			return selection.value.map((date) => brnCalendarIsoDay(dates, date));
		}
		case 'range': {
			const { start, end } = brnCalendarRangeOf(selection.value);
			return [start, end].map((date) => (date === null ? '' : brnCalendarIsoDay(dates, date)));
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
			return { mode: 'range', value: isRange(value) ? brnCalendarRangeSelectionOf(value) : NO_RANGE };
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

function timeSource<D>(selection: BrnCalendarSelection<D>): D | null {
	switch (selection.mode) {
		case 'single': {
			return selection.value;
		}
		case 'multiple': {
			return null;
		}
		case 'range': {
			return brnCalendarRangeOf(selection.value).start;
		}
	}
}

export function brnCalendarPickedDate<D>(
	dates: BrnCalendarDates<D>,
	selection: BrnCalendarSelection<D>,
	preserveTime: boolean,
	date: D,
): D {
	const source = preserveTime ? timeSource(selection) : null;
	return source === null
		? dates.startOfDay(date)
		: dates.set(source, { year: dates.getYear(date), month: dates.getMonth(date), day: dates.getDate(date) });
}
