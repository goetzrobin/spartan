import type { BrnTextDirection } from '@spartan-ng/brain/core';
import {
	brnCalendarInYear,
	brnCalendarMonthStart,
	brnCalendarSameMonth,
	brnCalendarShiftMonthStart,
	brnCalendarShiftYearStart,
} from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarSettledPickingState } from './brn-calendar-model';
import { BRN_CALENDAR_VIEW_COLUMNS, BRN_CALENDAR_YEARS_PER_PAGE, brnCalendarYearPage } from './brn-calendar-view-cells';

function shiftedYears<D>({ dates }: BrnCalendarContext<D>, cursor: D, years: number): D {
	const target = brnCalendarShiftYearStart(dates, cursor, years);
	return dates.getYear(target) === dates.getYear(cursor) + years ? target : cursor;
}

function shiftedMonths<D>({ dates }: BrnCalendarContext<D>, cursor: D, months: number): D {
	const target = brnCalendarShiftMonthStart(dates, cursor, months);
	return brnCalendarSameMonth(dates, brnCalendarShiftMonthStart(dates, target, -months), cursor) ? target : cursor;
}

function shiftedCells<D>(state: BrnCalendarSettledPickingState<D>, context: BrnCalendarContext<D>, cells: number): D {
	switch (state.kind) {
		case 'months': {
			return shiftedMonths(context, state.cursor, cells);
		}
		case 'years': {
			return shiftedYears(context, state.cursor, cells);
		}
	}
}

function yearsPerPage<D>(state: BrnCalendarSettledPickingState<D>): number {
	switch (state.kind) {
		case 'months': {
			return 1;
		}
		case 'years': {
			return BRN_CALENDAR_YEARS_PER_PAGE;
		}
	}
}

function edgeOf<D>(state: BrnCalendarSettledPickingState<D>, context: BrnCalendarContext<D>, last: boolean): D {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			return dates.set(state.cursor, { month: last ? dates.monthsInYear(state.cursor) - 1 : 0 });
		}
		case 'years': {
			const page = brnCalendarYearPage(context, state.cursor);
			return brnCalendarInYear(dates, state.cursor, last ? page.end : page.start);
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
	switch (key) {
		case 'ArrowRight': {
			return shiftedCells(state, context, forward);
		}
		case 'ArrowLeft': {
			return shiftedCells(state, context, -forward);
		}
		case 'ArrowDown': {
			return shiftedCells(state, context, BRN_CALENDAR_VIEW_COLUMNS);
		}
		case 'ArrowUp': {
			return shiftedCells(state, context, -BRN_CALENDAR_VIEW_COLUMNS);
		}
		case 'Home': {
			return brnCalendarMonthStart(dates, edgeOf(state, context, false));
		}
		case 'End': {
			return brnCalendarMonthStart(dates, edgeOf(state, context, true));
		}
		case 'PageUp': {
			return shiftedYears(context, state.cursor, -yearsPerPage(state));
		}
		case 'PageDown': {
			return shiftedYears(context, state.cursor, yearsPerPage(state));
		}
	}
	return null;
}
