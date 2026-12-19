import { brnCalendarNearestEnabledInMonth, type BrnCalendarSearchStep } from './brn-calendar-availability';
import {
	BRN_CALENDAR_MONTHS_PER_YEAR,
	brnCalendarMonthStart,
	brnCalendarSameMonth,
	brnCalendarShiftMonthStart,
} from './brn-calendar-dates';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarPickingState,
	BrnCalendarPickingView,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import {
	BRN_CALENDAR_YEARS_PER_PAGE,
	brnCalendarViewCells,
	brnCalendarYearOutOfRange,
	brnCalendarYearPage,
} from './brn-calendar-view-cells';
import { brnCalendarViewKeyTarget } from './brn-calendar-view-keys';
import {
	brnCalendarMonthOutOfRange,
	type BrnCalendarPlace,
	brnCalendarPlace,
	brnCalendarStepTarget,
	brnCalendarWindow,
} from './brn-calendar-views';

export function brnCalendarIgnored<D, Cause>(state: BrnCalendarState<D>): BrnCalendarStep<D, Cause> {
	return { state, commands: [], result: 'ignored' };
}

function cellOutOfRange<D>(state: BrnCalendarPickingState<D>, context: BrnCalendarContext<D>, date: D): boolean {
	switch (state.kind) {
		case 'months': {
			return brnCalendarMonthOutOfRange(context, date);
		}
		case 'years': {
			return brnCalendarYearOutOfRange(context, date);
		}
	}
}

function at<D>(state: BrnCalendarPickingState<D>, cursor: D): BrnCalendarPickingState<D> {
	return { kind: state.kind, focused: state.focused, month: state.month, cursor, from: null };
}

function sameCell<D>(state: BrnCalendarPickingState<D>, context: BrnCalendarContext<D>, a: D, b: D): boolean {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			return brnCalendarSameMonth(dates, a, b);
		}
		case 'years': {
			return dates.getYear(a) === dates.getYear(b);
		}
	}
}

function keyOrigin<D>(state: BrnCalendarPickingState<D>, context: BrnCalendarContext<D>, cell: D): D {
	return state.from !== null && sameCell(state, context, cell, state.from) ? state.cursor : cell;
}

function settled<D>(state: BrnCalendarPickingState<D>, context: BrnCalendarContext<D>): BrnCalendarPickingState<D> {
	const stop = brnCalendarViewCells(state, context).find((cell) => cell.tabStop);
	return stop === undefined ? state : at(state, stop.date);
}

function focusingCell<D, Cause>(
	state: BrnCalendarPickingState<D>,
	context: BrnCalendarContext<D>,
): readonly BrnCalendarCommand<D, Cause>[] {
	const stop = brnCalendarViewCells(state, context).find((cell) => cell.tabStop);
	return stop === undefined ? [] : [{ type: 'focus-cell', view: state.kind, date: stop.date }];
}

export function brnCalendarViewStepTarget<D>(
	state: BrnCalendarPickingState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): D | null {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			const target = brnCalendarShiftMonthStart(dates, state.cursor, step * BRN_CALENDAR_MONTHS_PER_YEAR);
			return brnCalendarYearOutOfRange(context, target) ? null : target;
		}
		case 'years': {
			const page = brnCalendarYearPage(context, state.cursor);
			const edge = dates.set(state.cursor, { year: step < 0 ? page.start - 1 : page.end + 1 });
			return brnCalendarYearOutOfRange(context, edge)
				? null
				: brnCalendarShiftMonthStart(
						dates,
						state.cursor,
						step * BRN_CALENDAR_YEARS_PER_PAGE * BRN_CALENDAR_MONTHS_PER_YEAR,
					);
		}
	}
}

export function brnCalendarNavigationBlocked<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	step: BrnCalendarSearchStep,
): boolean {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'moving': {
			return brnCalendarStepTarget(context, place, step) === null;
		}
		case 'months':
		case 'years': {
			return brnCalendarViewStepTarget(state, context, step) === null;
		}
	}
}

function cellFocused<D, Cause>(
	state: BrnCalendarPickingState<D>,
	focused: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const cell = brnCalendarMonthStart(context.dates, focused);
	const onCursor = sameCell(state, context, cell, state.cursor);
	if (state.from === null) {
		return onCursor ? brnCalendarIgnored(state) : { state: at(state, cell), commands: [], result: 'accepted' };
	}
	return onCursor ? { state: at(state, state.cursor), commands: [], result: 'accepted' } : brnCalendarIgnored(state);
}

function cellKeyPressed<D, Cause>(
	state: BrnCalendarPickingState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'cell-key-pressed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	if (context.disabled || event.modifiers.length > 0) return brnCalendarIgnored(state);
	const cell = brnCalendarMonthStart(context.dates, event.cell);
	const origin = at(state, keyOrigin(state, context, cell));
	const target = brnCalendarViewKeyTarget(origin, context, event.key, event.direction);
	if (target === null) return brnCalendarIgnored(state);
	const prevented: BrnCalendarCommand<D, Cause> = { type: 'prevent-default', cause: event.cause };
	if (cellOutOfRange(state, context, target)) return { state, commands: [prevented], result: 'ignored' };
	const moved: BrnCalendarPickingState<D> = {
		...origin,
		cursor: target,
		from: sameCell(state, context, target, cell) ? null : cell,
	};
	return { state: moved, commands: [prevented, ...focusingCell<D, Cause>(moved, context)], result: 'accepted' };
}

function monthCellPressed<D, Cause>(
	state: BrnCalendarPickingState<D>,
	month: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (state.kind) {
		case 'years': {
			return brnCalendarIgnored(state);
		}
		case 'months': {
			const start = brnCalendarMonthStart(dates, month);
			const focused = brnCalendarNearestEnabledInMonth(context, start, dates.getDate(state.focused));
			if (context.disabled || focused === null) return brnCalendarIgnored(state);
			return {
				state: { kind: 'resting', focused, month: brnCalendarWindow(context, state.month, focused) },
				commands: [{ type: 'focus-day', date: focused, month: start }],
				result: 'accepted',
			};
		}
	}
}

function yearCellPressed<D, Cause>(
	state: BrnCalendarPickingState<D>,
	year: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			return brnCalendarIgnored(state);
		}
		case 'years': {
			if (brnCalendarYearOutOfRange(context, year)) return brnCalendarIgnored(state);
			const cursor = brnCalendarMonthStart(dates, dates.set(state.cursor, { year: dates.getYear(year) }));
			const months = settled<D>(
				{ kind: 'months', focused: state.focused, month: state.month, cursor, from: null },
				context,
			);
			return { state: months, commands: focusingCell<D, Cause>(months, context), result: 'accepted' };
		}
	}
}

function viewStepped<D, Cause>(
	state: BrnCalendarPickingState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): BrnCalendarStep<D, Cause> {
	const cursor = brnCalendarViewStepTarget(state, context, step);
	return cursor === null
		? brnCalendarIgnored(state)
		: { state: settled(at(state, cursor), context), commands: [], result: 'accepted' };
}

export function brnCalendarViewOpened<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	view: BrnCalendarPickingView,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return brnCalendarIgnored(state);
	const place = brnCalendarPlace(state, context);
	return {
		state: {
			kind: view,
			focused: place.focused,
			month: place.month,
			cursor: brnCalendarMonthStart(context.dates, place.focused),
			from: null,
		},
		commands: [],
		result: 'accepted',
	};
}

export function brnCalendarPickingStep<D, Cause>(
	state: BrnCalendarPickingState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (event.type) {
		case 'day-focused':
		case 'days-blurred':
		case 'key-pressed':
		case 'day-pressed':
		case 'month-picked':
		case 'year-picked': {
			return brnCalendarIgnored(state);
		}
		case 'previous-month-pressed': {
			return viewStepped(state, context, -1);
		}
		case 'next-month-pressed': {
			return viewStepped(state, context, 1);
		}
		case 'view-opened': {
			return context.disabled || event.view === state.kind
				? brnCalendarIgnored(state)
				: {
						state: settled(
							{ kind: event.view, focused: state.focused, month: state.month, cursor: state.cursor, from: null },
							context,
						),
						commands: [],
						result: 'accepted',
					};
		}
		case 'view-closed': {
			return {
				state: { kind: 'resting', focused: state.focused, month: state.month },
				commands: [],
				result: 'accepted',
			};
		}
		case 'month-cell-pressed': {
			return monthCellPressed(state, event.month, context);
		}
		case 'year-cell-pressed': {
			return yearCellPressed(state, event.year, context);
		}
		case 'cell-focused': {
			return cellFocused(state, event.cell, context);
		}
		case 'cell-key-pressed': {
			return cellKeyPressed(state, event, context);
		}
	}
}
