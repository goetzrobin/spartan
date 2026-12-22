import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { brnMonthsInYear } from '@spartan-ng/brain/core/pure';
import type { BrnCalendarSearchStep } from './brn-calendar-availability';
import {
	brnCalendarInYear,
	brnCalendarMonthStart,
	brnCalendarSameMonth,
	brnCalendarShiftMonthStart,
	brnCalendarShiftYearStart,
} from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarSettledPickingState } from './brn-calendar-model';
import { BRN_CALENDAR_VIEW_COLUMNS, BRN_CALENDAR_YEARS_PER_PAGE, brnCalendarYearPage } from './brn-calendar-view-cells';
import { brnCalendarYearOutOfRange } from './brn-calendar-views';

export function brnCalendarInYearShown<D>(context: BrnCalendarContext<D>, cursor: D, year: number): D {
	const { dates, supported } = context;
	const first = supported === null ? year : Math.max(year, dates.getYear(supported.first));
	return brnCalendarInYear(dates, cursor, supported === null ? first : Math.min(first, dates.getYear(supported.last)));
}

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
			return dates.set(state.cursor, { month: last ? brnMonthsInYear(dates, state.cursor) - 1 : 0 });
		}
		case 'years': {
			const page = brnCalendarYearPage(context, state.cursor);
			return brnCalendarInYearShown(context, state.cursor, last ? page.end : page.start);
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

export function brnCalendarViewStepTarget<D>(
	state: BrnCalendarSettledPickingState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): D | null {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			const target = brnCalendarShiftYearStart(dates, state.cursor, step);
			const stays = dates.getYear(target) === dates.getYear(state.cursor);
			return stays || brnCalendarYearOutOfRange(context, target) ? null : target;
		}
		case 'years': {
			const page = brnCalendarYearPage(context, state.cursor);
			const wanted = step < 0 ? page.start - 1 : page.end + 1;
			const edge = brnCalendarInYear(dates, state.cursor, wanted);
			return dates.getYear(edge) !== wanted || brnCalendarYearOutOfRange(context, edge)
				? null
				: brnCalendarInYearShown(
						context,
						state.cursor,
						dates.getYear(state.cursor) + step * BRN_CALENDAR_YEARS_PER_PAGE,
					);
		}
	}
}
