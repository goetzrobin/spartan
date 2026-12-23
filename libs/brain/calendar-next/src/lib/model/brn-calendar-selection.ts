import { brnRequireIsoDay } from '@spartan-ng/brain/core/pure';
import type { BrnCalendarLimits } from './brn-calendar-availability';
import { type BrnCalendarDates, brnCalendarIsoDay, brnCalendarSameDay } from './brn-calendar-dates';
import {
	BRN_CALENDAR_NO_RANGE,
	type BrnCalendarPickedDate,
	type BrnCalendarRange,
	brnCalendarRangeAfterPress,
	brnCalendarRangeAnchor,
	type BrnCalendarRangeMarks,
	brnCalendarRangeMarks,
	brnCalendarRangeOf,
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
			return selection.value.kind === 'empty' ? null : brnCalendarRangeOf(selection.value);
		}
	}
}

export function brnCalendarSelect<D>(
	limits: BrnCalendarLimits<D>,
	selection: BrnCalendarSelection<D>,
	date: D,
	picked: BrnCalendarPickedDate<D> = () => date,
): BrnCalendarSelection<D> | null {
	const { dates } = limits;
	switch (selection.mode) {
		case 'single': {
			const same = selection.value !== null && brnCalendarSameDay(dates, selection.value, date);
			if (same && selection.required) return null;
			return { ...selection, value: same ? null : picked(selection.value) };
		}
		case 'multiple': {
			const kept = selection.value.filter((entry) => !brnCalendarSameDay(dates, entry, date));
			if (kept.length < selection.value.length) {
				return kept.length < selection.min ? null : { ...selection, value: kept };
			}
			const full = selection.max !== null && selection.value.length >= selection.max;
			return { ...selection, value: full ? [picked(null)] : [...selection.value, picked(null)] };
		}
		case 'range': {
			const value = brnCalendarRangeAfterPress(limits, selection, selection.value, date, picked);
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
	dates: BrnCalendarDates<D> & { now(): D },
	selection: BrnCalendarSelection<D>,
): readonly string[] {
	brnRequireIsoDay(dates);
	switch (selection.mode) {
		case 'single': {
			return [brnCalendarIsoDay(dates, selection.value)];
		}
		case 'multiple': {
			return selection.value.map((date) => brnCalendarIsoDay(dates, date));
		}
		case 'range': {
			const { start, end } = brnCalendarRangeOf(selection.value);
			return [start, end].map((date) => brnCalendarIsoDay(dates, date));
		}
	}
}

export function brnCalendarIsRange<D>(value: BrnCalendarValue<D>): value is BrnCalendarRange<D> {
	return typeof value === 'object' && value !== null && !Array.isArray(value) && 'start' in value && 'end' in value;
}

export function brnCalendarIsList<D>(value: BrnCalendarValue<D>): value is readonly D[] {
	return Array.isArray(value);
}

export function brnCalendarSelectionOf<D>(
	rules: BrnCalendarSelectionRules,
	value: BrnCalendarValue<D>,
): BrnCalendarSelection<D> {
	switch (rules.mode) {
		case 'single': {
			return {
				mode: 'single',
				value: brnCalendarIsList(value) || brnCalendarIsRange(value) ? null : value,
				required: rules.required,
			};
		}
		case 'multiple': {
			return {
				mode: 'multiple',
				value: brnCalendarIsList(value) ? value : [],
				min: Math.max(rules.min, rules.required ? 1 : 0),
				max: rules.max,
			};
		}
		case 'range': {
			return {
				mode: 'range',
				value: brnCalendarIsRange(value) ? brnCalendarRangeSelectionOf(value) : BRN_CALENDAR_NO_RANGE,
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
	if (brnCalendarIsList(value)) return value.length > 0;
	if (brnCalendarIsRange(value)) return value.start !== null || value.end !== null;
	return value !== null;
}

function hasAnEnd<D>(value: BrnCalendarValue<D>): value is BrnCalendarValue<D> & Partial<BrnCalendarRange<D>> {
	return (
		typeof value === 'object' && value !== null && !brnCalendarIsList(value) && ('start' in value || 'end' in value)
	);
}

export function brnCalendarValueFrom<D>(raw: unknown): BrnCalendarValue<D> {
	const value = (raw ?? null) as BrnCalendarValue<D>;
	if (!hasAnEnd(value)) return value;
	const { start, end } = value;
	return start !== undefined && end !== undefined ? value : { start: start ?? null, end: end ?? null };
}

function withoutEmptyRange<D>(value: BrnCalendarValue<D>): BrnCalendarValue<D> {
	return brnCalendarIsRange(value) && !brnCalendarValueFilled(value) ? null : value;
}

export type BrnCalendarSameDates<D> = (a: D, b: D) => boolean;

function sameOrBothNull<D>(same: BrnCalendarSameDates<D>, a: D | null, b: D | null): boolean {
	return a === null || b === null ? a === b : same(a, b);
}

export function brnCalendarValuesMatch<D>(
	same: BrnCalendarSameDates<D>,
	first: BrnCalendarValue<D>,
	second: BrnCalendarValue<D>,
): boolean {
	const a = withoutEmptyRange(first);
	const b = withoutEmptyRange(second);
	if (brnCalendarIsList(a) || brnCalendarIsList(b)) {
		return (
			brnCalendarIsList(a) &&
			brnCalendarIsList(b) &&
			a.length === b.length &&
			a.every((entry, index) => sameOrBothNull(same, entry, b[index] ?? null))
		);
	}
	if (brnCalendarIsRange(a) || brnCalendarIsRange(b)) {
		return (
			brnCalendarIsRange(a) &&
			brnCalendarIsRange(b) &&
			sameOrBothNull(same, a.start, b.start) &&
			sameOrBothNull(same, a.end, b.end)
		);
	}
	return sameOrBothNull(same, a, b);
}

export function brnCalendarValuesEqual<D>(
	dates: BrnCalendarDates<D>,
	a: BrnCalendarValue<D>,
	b: BrnCalendarValue<D>,
): boolean {
	return brnCalendarValuesMatch((one, other) => brnCalendarSameDay(dates, one, other), a, b);
}

export function brnCalendarPicking<D>(
	dates: BrnCalendarDates<D>,
	preserveTime: boolean,
	date: D,
): BrnCalendarPickedDate<D> {
	return (replaced) =>
		preserveTime && replaced !== null
			? dates.set(replaced, { year: dates.getYear(date), month: dates.getMonth(date), day: dates.getDate(date) })
			: dates.startOfDay(date);
}
