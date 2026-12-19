import {
	brnCalendarAfterMax,
	brnCalendarBeforeMin,
	brnCalendarNearestEnabledInMonth,
	type BrnCalendarSearchStep,
	brnCalendarSettle,
	brnCalendarUnavailable,
} from './brn-calendar-availability';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	BRN_CALENDAR_MONTHS_PER_YEAR,
	brnCalendarCompareMonths,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarSameMonth,
	brnCalendarShiftDays,
	brnCalendarShiftMonthStart,
	brnCalendarWeekEnd,
	brnCalendarWeekStart,
} from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarState } from './brn-calendar-model';
import {
	type BrnCalendarDaySelection,
	brnCalendarDaySelection,
	brnCalendarSelectionAnchor,
} from './brn-calendar-selection';

export interface BrnCalendarPlace<D> {
	readonly focused: D;
	readonly month: D;
}

export interface BrnCalendarDayMarks extends BrnCalendarDaySelection {
	readonly outside: boolean;
	readonly today: boolean;
	readonly disabled: boolean;
	readonly tabStop: boolean;
	readonly focused: boolean;
	readonly selectedSingle: boolean;
}

const WEEKS_LIMIT = 8;

export function brnCalendarWindow<D>(context: BrnCalendarContext<D>, month: D, focused: D): D {
	const { dates } = context;
	const span = Math.max(context.numberOfMonths, 1) - 1;
	if (brnCalendarCompareMonths(dates, focused, month) < 0) return brnCalendarMonthStart(dates, focused);
	if (brnCalendarCompareMonths(dates, focused, brnCalendarShiftMonthStart(dates, month, span)) > 0) {
		return brnCalendarShiftMonthStart(dates, focused, -span);
	}
	return brnCalendarMonthStart(dates, month);
}

export function brnCalendarPlace<D>(state: BrnCalendarState<D>, context: BrnCalendarContext<D>): BrnCalendarPlace<D> {
	switch (state.kind) {
		case 'pristine': {
			const start = brnCalendarSelectionAnchor(context.selection) ?? context.defaultFocused ?? context.today;
			const focused = brnCalendarSettle(context, start);
			return { focused, month: brnCalendarMonthStart(context.dates, focused) };
		}
		case 'resting':
		case 'active':
		case 'moving':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			const focused = brnCalendarSettle(context, state.focused);
			return { focused, month: brnCalendarWindow(context, state.month, focused) };
		}
	}
}

export function brnCalendarMonths<D>(context: BrnCalendarContext<D>, month: D): readonly D[] {
	return Array.from({ length: Math.max(context.numberOfMonths, 1) }, (_, index) =>
		brnCalendarShiftMonthStart(context.dates, month, index),
	);
}

export function brnCalendarWeeks<D>(context: BrnCalendarContext<D>, month: D): readonly (readonly D[])[] {
	const { dates, weekStartsOn } = context;
	const last = brnCalendarWeekEnd(dates, brnCalendarMonthEnd(dates, month), weekStartsOn);
	const weeks: D[][] = [];
	for (
		let start = brnCalendarWeekStart(dates, brnCalendarMonthStart(dates, month), weekStartsOn);
		weeks.length < WEEKS_LIMIT && dates.compare(start, last) <= 0;
		start = brnCalendarShiftDays(dates, start, BRN_CALENDAR_DAYS_PER_WEEK)
	) {
		weeks.push(Array.from({ length: BRN_CALENDAR_DAYS_PER_WEEK }, (_, day) => brnCalendarShiftDays(dates, start, day)));
	}
	return weeks;
}

export function brnCalendarWeekdays<D>(context: BrnCalendarContext<D>, month: D): readonly D[] {
	const start = brnCalendarWeekStart(context.dates, brnCalendarMonthStart(context.dates, month), context.weekStartsOn);
	return Array.from({ length: BRN_CALENDAR_DAYS_PER_WEEK }, (_, day) =>
		brnCalendarShiftDays(context.dates, start, day),
	);
}

export function brnCalendarDayDisabled<D>(context: BrnCalendarContext<D>, date: D): boolean {
	return context.disabled || brnCalendarUnavailable(context, date);
}

function focusInDays<D>(state: BrnCalendarState<D>): boolean {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return false;
		}
		case 'active':
		case 'moving': {
			return true;
		}
	}
}

export function brnCalendarDayMarks<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	month: D,
	date: D,
): BrnCalendarDayMarks {
	const { dates } = context;
	const outside = !brnCalendarSameMonth(dates, date, month);
	const selection = brnCalendarDaySelection(dates, context.selection, date);
	const tabStop = !outside && brnCalendarSameDay(dates, date, place.focused);
	return {
		...selection,
		outside,
		today: brnCalendarSameDay(dates, date, context.today),
		disabled: brnCalendarDayDisabled(context, date),
		tabStop,
		focused: tabStop && focusInDays(state),
		selectedSingle: selection.selected && !selection.rangeStart && !selection.rangeEnd,
	};
}

export function brnCalendarStepTarget<D>(
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	step: BrnCalendarSearchStep,
): D | null {
	if (context.disabled) return null;
	const month = brnCalendarShiftMonthStart(context.dates, place.focused, step);
	return brnCalendarNearestEnabledInMonth(context, month, context.dates.getDate(place.focused));
}

export interface BrnCalendarMonthOption<D> {
	readonly value: number;
	readonly month: D;
	readonly selected: boolean;
	readonly disabled: boolean;
}

export interface BrnCalendarYearOption<D> {
	readonly value: number;
	readonly month: D;
	readonly selected: boolean;
	readonly disabled: boolean;
}

export interface BrnCalendarYearSpan {
	readonly before: number;
	readonly after: number;
}

export function brnCalendarMonthOutOfRange<D>(context: BrnCalendarContext<D>, month: D): boolean {
	const { dates } = context;
	return (
		context.disabled ||
		brnCalendarBeforeMin(context, brnCalendarMonthEnd(dates, month)) ||
		brnCalendarAfterMax(context, brnCalendarMonthStart(dates, month))
	);
}

export function brnCalendarYearOutOfRange<D>(context: BrnCalendarContext<D>, date: D): boolean {
	const { dates, min, max } = context;
	const year = dates.getYear(date);
	return context.disabled || (min !== null && year < dates.getYear(min)) || (max !== null && year > dates.getYear(max));
}

export function brnCalendarNearestMonth<D>(context: BrnCalendarContext<D>, month: D): D {
	const { dates, min, max } = context;
	if (min !== null && brnCalendarCompareMonths(dates, month, min) < 0) return brnCalendarMonthStart(dates, min);
	if (max !== null && brnCalendarCompareMonths(dates, month, max) > 0) return brnCalendarMonthStart(dates, max);
	return brnCalendarMonthStart(dates, month);
}

export function brnCalendarMonthPosition<D>(
	context: BrnCalendarContext<D>,
	shown: readonly D[],
	month: D,
): number | null {
	const position = shown.findIndex((entry) => brnCalendarSameMonth(context.dates, entry, month));
	return position === -1 ? null : position;
}

export function brnCalendarMonthOptions<D>(
	context: BrnCalendarContext<D>,
	shown: D,
): readonly BrnCalendarMonthOption<D>[] {
	const { dates } = context;
	const first = brnCalendarMonthStart(dates, shown);
	const current = dates.getMonth(first);
	return Array.from({ length: BRN_CALENDAR_MONTHS_PER_YEAR }, (_, value) => {
		const month = brnCalendarMonthStart(dates, dates.set(first, { month: value }));
		return { value, month, selected: value === current, disabled: brnCalendarMonthOutOfRange(context, month) };
	});
}

export function brnCalendarYearOptions<D>(
	context: BrnCalendarContext<D>,
	shown: D,
	span: BrnCalendarYearSpan,
): readonly BrnCalendarYearOption<D>[] {
	const { dates } = context;
	const first = brnCalendarMonthStart(dates, shown);
	const current = dates.getYear(first);
	const today = dates.getYear(context.today);
	const from = Math.min(today - Math.max(span.before, 0), current);
	const to = Math.max(today + Math.max(span.after, 0), current);
	return Array.from({ length: to - from + 1 }, (_, index) => {
		const value = from + index;
		const month = brnCalendarMonthStart(dates, dates.set(first, { year: value }));
		return { value, month, selected: value === current, disabled: brnCalendarYearOutOfRange(context, month) };
	});
}
