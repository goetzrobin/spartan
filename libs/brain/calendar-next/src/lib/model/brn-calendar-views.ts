import {
	type BrnCalendarSearchStep,
	brnCalendarNearestEnabledInMonth,
	brnCalendarSettle,
	brnCalendarUnavailable,
} from './brn-calendar-availability';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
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
		case 'active': {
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

export function brnCalendarDayMarks<D>(
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	month: D,
	date: D,
): BrnCalendarDayMarks {
	const { dates } = context;
	const outside = !brnCalendarSameMonth(dates, date, month);
	return {
		...brnCalendarDaySelection(dates, context.selection, date),
		outside,
		today: brnCalendarSameDay(dates, date, context.today),
		disabled: brnCalendarDayDisabled(context, date),
		tabStop: !outside && brnCalendarSameDay(dates, date, place.focused),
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
