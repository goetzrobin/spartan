import { brnCalendarNearestEnabledInMonth, type BrnCalendarSearchStep } from './brn-calendar-availability';
import { brnCalendarInYear, brnCalendarMonthStart, brnCalendarShiftYearStart } from './brn-calendar-dates';
import { brnCalendarMoved } from './brn-calendar-focusing';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarPickingState,
	BrnCalendarPickingView,
	BrnCalendarSettledPickingState,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import {
	brnCalendarCellOutOfRange,
	brnCalendarPickingAt,
	brnCalendarPickingMoving,
	brnCalendarPickingSettled,
	brnCalendarPickingView,
	brnCalendarSameCell,
} from './brn-calendar-picking';
import { brnCalendarAdopted, type BrnCalendarPlace, brnCalendarPlace, brnCalendarWindow } from './brn-calendar-place';
import { BRN_CALENDAR_YEARS_PER_PAGE, brnCalendarViewCells, brnCalendarYearPage } from './brn-calendar-view-cells';
import { brnCalendarViewKeyTarget } from './brn-calendar-view-keys';
import { brnCalendarNavigationLocked, brnCalendarStepTarget, brnCalendarYearOutOfRange } from './brn-calendar-views';
import { brnCalendarZoneChanged } from './brn-calendar-zone';

export function brnCalendarIgnored<D, Cause>(state: BrnCalendarState<D>): BrnCalendarStep<D, Cause> {
	return { state, commands: [], result: 'ignored' };
}

function keyOrigin<D>(state: BrnCalendarPickingState<D>, context: BrnCalendarContext<D>, cell: D): D {
	switch (state.kind) {
		case 'months':
		case 'years': {
			return cell;
		}
		case 'months-moving':
		case 'years-moving': {
			return brnCalendarSameCell(brnCalendarPickingSettled(state), context, cell, state.from) ? state.cursor : cell;
		}
	}
}

function settled<D>(
	state: BrnCalendarSettledPickingState<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarSettledPickingState<D> {
	const stop = brnCalendarViewCells(state, context).find((cell) => cell.tabStop);
	return stop === undefined ? state : brnCalendarPickingAt(state, stop.date);
}

function focusingCell<D, Cause>(
	state: BrnCalendarPickingState<D>,
	context: BrnCalendarContext<D>,
): readonly BrnCalendarCommand<D, Cause>[] {
	const stop = brnCalendarViewCells(state, context).find((cell) => cell.tabStop);
	return stop === undefined ? [] : [{ type: 'focus-cell', view: brnCalendarPickingView(state), date: stop.date }];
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
				: brnCalendarShiftYearStart(dates, state.cursor, step * BRN_CALENDAR_YEARS_PER_PAGE);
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
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'moving-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving': {
			return brnCalendarStepTarget(context, place, step) === null;
		}
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return brnCalendarViewStepTarget(brnCalendarPickingSettled(state), context, step) === null;
		}
	}
}

function cellFocused<D, Cause>(
	state: BrnCalendarPickingState<D>,
	focused: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const cell = brnCalendarMonthStart(context.dates, focused);
	const onCursor = brnCalendarSameCell(brnCalendarPickingSettled(state), context, cell, state.cursor);
	switch (state.kind) {
		case 'months':
		case 'years': {
			return onCursor
				? brnCalendarIgnored(state)
				: { state: brnCalendarPickingAt(state, cell), commands: [], result: 'accepted' };
		}
		case 'months-moving':
		case 'years-moving': {
			return onCursor
				? { state: brnCalendarPickingSettled(state), commands: [], result: 'accepted' }
				: brnCalendarIgnored(state);
		}
	}
}

function cellKeyPressed<D, Cause>(
	state: BrnCalendarPickingState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'cell-key-pressed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	if (context.disabled || event.modifiers.length > 0) return brnCalendarIgnored(state);
	const cell = brnCalendarMonthStart(context.dates, event.cell);
	const origin = brnCalendarPickingAt(state, keyOrigin(state, context, cell));
	const target = brnCalendarViewKeyTarget(origin, context, event.key, event.direction);
	if (target === null) return brnCalendarIgnored(state);
	const prevented: BrnCalendarCommand<D, Cause> = { type: 'prevent-default', cause: event.cause };
	if (brnCalendarCellOutOfRange(origin, context, target)) return { state, commands: [prevented], result: 'ignored' };
	const moved = brnCalendarSameCell(origin, context, target, cell)
		? brnCalendarPickingAt(origin, target)
		: brnCalendarPickingMoving(origin, target, cell);
	return { state: moved, commands: [prevented, ...focusingCell<D, Cause>(moved, context)], result: 'accepted' };
}

function monthCellPressed<D, Cause>(
	state: BrnCalendarPickingState<D>,
	month: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (state.kind) {
		case 'years':
		case 'years-moving': {
			return brnCalendarIgnored(state);
		}
		case 'months':
		case 'months-moving': {
			const start = brnCalendarMonthStart(dates, context.disableNavigation ? state.focused : month);
			const focused = brnCalendarNearestEnabledInMonth(context, start, dates.getDate(state.focused));
			if (context.disabled || focused === null) return brnCalendarIgnored(state);
			return brnCalendarMoved(
				context,
				brnCalendarPlace(state, context),
				focused,
				brnCalendarWindow(context, state.month, focused),
				{ kind: 'unknown' },
			);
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
		case 'months':
		case 'months-moving': {
			return brnCalendarIgnored(state);
		}
		case 'years':
		case 'years-moving': {
			if (brnCalendarYearOutOfRange(context, year)) return brnCalendarIgnored(state);
			const cursor = brnCalendarInYear(dates, state.cursor, dates.getYear(year));
			const months = settled<D>({ kind: 'months', focused: state.focused, month: state.month, cursor }, context);
			return { state: months, commands: focusingCell<D, Cause>(months, context), result: 'accepted' };
		}
	}
}

function viewStepped<D, Cause>(
	state: BrnCalendarPickingState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): BrnCalendarStep<D, Cause> {
	const cursor = brnCalendarViewStepTarget(brnCalendarPickingSettled(state), context, step);
	return cursor === null
		? brnCalendarIgnored(state)
		: { state: settled(brnCalendarPickingAt(state, cursor), context), commands: [], result: 'accepted' };
}

export function brnCalendarViewOpened<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	view: BrnCalendarPickingView,
): BrnCalendarStep<D, Cause> {
	if (brnCalendarNavigationLocked(context)) return brnCalendarIgnored(state);
	const place = brnCalendarPlace(state, context);
	return {
		state: {
			kind: view,
			focused: place.focused,
			month: place.month,
			cursor: brnCalendarMonthStart(context.dates, place.focused),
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
		case 'time-zone-input': {
			return brnCalendarZoneChanged(state, event.previous, context);
		}
		case 'month-input': {
			return {
				state: brnCalendarAdopted(state, context),
				commands: [],
				result: 'accepted',
			};
		}
		case 'day-focused':
		case 'days-blurred':
		case 'day-focus-missed':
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
			return brnCalendarNavigationLocked(context) || event.view === brnCalendarPickingView(state)
				? brnCalendarIgnored(state)
				: {
						state: settled(
							{ kind: event.view, focused: state.focused, month: state.month, cursor: state.cursor },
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
