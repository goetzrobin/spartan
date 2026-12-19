import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { BRN_CALENDAR_MONTHS_PER_YEAR, brnCalendarMonthStart, brnCalendarShiftMonthStart } from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarSettledPickingState } from './brn-calendar-model';
import { BRN_CALENDAR_VIEW_COLUMNS, brnCalendarYearPage } from './brn-calendar-view-cells';

function monthsPerCell<D>(state: BrnCalendarSettledPickingState<D>): number {
	switch (state.kind) {
		case 'months': {
			return 1;
		}
		case 'years': {
			return BRN_CALENDAR_MONTHS_PER_YEAR;
		}
	}
}

function edgeOf<D>(state: BrnCalendarSettledPickingState<D>, context: BrnCalendarContext<D>, last: boolean): D {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			return dates.set(state.cursor, { month: last ? BRN_CALENDAR_MONTHS_PER_YEAR - 1 : 0 });
		}
		case 'years': {
			const page = brnCalendarYearPage(context, state.cursor);
			return dates.set(state.cursor, { year: last ? page.end : page.start });
		}
	}
}

export function brnCalendarViewKeyTarget<D>(
	state: BrnCalendarSettledPickingState<D>,
	context: BrnCalendarContext<D>,
	key: string,
	direction: BrnTextDirection,
): D | null {
	const { dates } = context;
	const forward = direction === 'rtl' ? -1 : 1;
	const cell = monthsPerCell(state);
	const page = cell * BRN_CALENDAR_MONTHS_PER_YEAR;
	switch (key) {
		case 'ArrowRight': {
			return brnCalendarShiftMonthStart(dates, state.cursor, forward * cell);
		}
		case 'ArrowLeft': {
			return brnCalendarShiftMonthStart(dates, state.cursor, -forward * cell);
		}
		case 'ArrowDown': {
			return brnCalendarShiftMonthStart(dates, state.cursor, BRN_CALENDAR_VIEW_COLUMNS * cell);
		}
		case 'ArrowUp': {
			return brnCalendarShiftMonthStart(dates, state.cursor, -BRN_CALENDAR_VIEW_COLUMNS * cell);
		}
		case 'Home': {
			return brnCalendarMonthStart(dates, edgeOf(state, context, false));
		}
		case 'End': {
			return brnCalendarMonthStart(dates, edgeOf(state, context, true));
		}
		case 'PageUp': {
			return brnCalendarShiftMonthStart(dates, state.cursor, -page);
		}
		case 'PageDown': {
			return brnCalendarShiftMonthStart(dates, state.cursor, page);
		}
	}
	return null;
}
