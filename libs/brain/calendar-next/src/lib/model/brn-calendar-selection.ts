import type { BrnCalendarLimits } from './brn-calendar-availability';
import { type BrnCalendarDates, brnCalendarIsoDay, brnCalendarSameDay } from './brn-calendar-dates';
import {
	BRN_CALENDAR_NO_RANGE,
	type BrnCalendarRange,
	brnCalendarRangeAfterPress,
	brnCalendarRangeAnchor,
	type BrnCalendarRangeMarks,
	brnCalendarRangeMarks,
	brnCalendarRangeOf,
	brnCalendarRangePressOf,
	brnCalendarRangeReplaced,
	type BrnCalendarRangeRules,
	type BrnCalendarRangeSelection,
	brnCalendarRangeSelectionOf,
} from './brn-calendar-range';

export type BrnCalendarSelection<D> =
	| { readonly mode: 'single'; readonly value: D | null; readonly required: boolean }
	| { readonly mode: 'multiple'; readonly value: readonly D[]; readonly min: number; readonly max: number | null }
	| ({ readonly mode: 'range'; readonly value: BrnCalendarRangeSelection<D> } & BrnCalendarRangeRules);

export type BrnCalendarMode = BrnCalendarSelection<unknown>['mode'];

export type BrnCalendarValue<D> = D | readonly D[] | BrnCalendarRange<D> | null;

export interface BrnCalendarSelectionRules {
	readonly mode: BrnCalendarMode;
	readonly required: boolean;
	readonly min: number;
	readonly max: number | null;
	readonly excludeDisabled: boolean;
	readonly resetOnSelect: boolean;
}

export type BrnCalendarDaySelection = BrnCalendarRangeMarks;

const UNSELECTED: BrnCalendarDaySelection = { selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: false };
const SELECTED: BrnCalendarDaySelection = { ...UNSELECTED, selected: true };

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
	limits: BrnCalendarLimits<D>,
	selection: BrnCalendarSelection<D>,
	date: D,
): BrnCalendarSelection<D> | null {
	const { dates } = limits;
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
			const full = selection.max !== null && selection.value.length >= selection.max;
			return { ...selection, value: full ? [date] : [...selection.value, date] };
		}
		case 'range': {
			const value = brnCalendarRangeAfterPress(limits, selection, selection.value, date);
			return value === null ? null : { ...selection, value };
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
			return brnCalendarRangeAnchor(selection.value);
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
			return brnCalendarRangeMarks({ dates }, selection.value, date);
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
			return {
				mode: 'multiple',
				value: isList(value) ? value : [],
				min: Math.max(rules.min, rules.required ? 1 : 0),
				max: rules.max,
			};
		}
		case 'range': {
			return {
				mode: 'range',
				value: isRange(value) ? brnCalendarRangeSelectionOf(value) : BRN_CALENDAR_NO_RANGE,
				required: rules.required,
				min: rules.min,
				max: rules.max,
				excludeDisabled: rules.excludeDisabled,
				resetOnSelect: rules.resetOnSelect,
			};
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

function timeSource<D>(limits: BrnCalendarLimits<D>, selection: BrnCalendarSelection<D>, date: D): D | null {
	switch (selection.mode) {
		case 'single': {
			return selection.value;
		}
		case 'multiple': {
			return null;
		}
		case 'range': {
			return brnCalendarRangeReplaced(brnCalendarRangePressOf(limits, selection, selection.value, date));
		}
	}
}

export function brnCalendarPickedDate<D>(
	limits: BrnCalendarLimits<D>,
	selection: BrnCalendarSelection<D>,
	preserveTime: boolean,
	date: D,
): D {
	const { dates } = limits;
	const source = preserveTime ? timeSource(limits, selection, date) : null;
	return source === null
		? dates.startOfDay(date)
		: dates.set(source, { year: dates.getYear(date), month: dates.getMonth(date), day: dates.getDate(date) });
}
