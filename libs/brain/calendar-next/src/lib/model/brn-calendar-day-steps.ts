import { brnCalendarResolve } from './brn-calendar-availability';
import { brnCalendarInYear, brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarDayFocused, brnCalendarDayFocusMissed, brnCalendarDaysBlurred } from './brn-calendar-day-focus';
import {
	brnCalendarFocusing,
	type BrnCalendarFocusSource,
	brnCalendarFocusSource,
	brnCalendarMoved,
} from './brn-calendar-focusing';
import { brnCalendarKeyMove } from './brn-calendar-keys';
import type {
	BrnCalendarChangeReason,
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarPlacedDaysState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarMonthPicked, brnCalendarMonthStepped } from './brn-calendar-month-steps';
import {
	brnCalendarFocusBeyond,
	brnCalendarNearestMonth,
	brnCalendarPlace,
	type BrnCalendarPlace,
	brnCalendarReach,
	brnCalendarShows,
	brnCalendarWindow,
} from './brn-calendar-place';
import { brnCalendarPicking, brnCalendarSelect } from './brn-calendar-selection';
import { brnCalendarIgnored, brnCalendarViewOpened } from './brn-calendar-view-steps';
import { brnCalendarDayDisabled } from './brn-calendar-views';
import { brnCalendarZoneChanged } from './brn-calendar-zone';

export function brnCalendarMonthReplaced<D, Cause>(
	state: BrnCalendarPlacedDaysState<D>,
	context: BrnCalendarContext<D>,
	wanted: D,
): BrnCalendarStep<D, Cause> {
	const { focused, month } = brnCalendarPlace({ kind: 'resting', focused: wanted, month: state.month }, context);
	const kept = brnCalendarSameDay(context.dates, state.focused, focused);
	const focus = [brnCalendarFocusing<D, Cause>(context, focused)];
	switch (state.kind) {
		case 'resting': {
			return { state: { kind: 'resting', focused, month }, commands: [], result: 'accepted' };
		}
		case 'active': {
			return { state: { kind: kept ? 'active' : 'arriving', focused, month }, commands: focus, result: 'accepted' };
		}
		case 'arriving':
		case 'beyond': {
			return { state: { kind: 'arriving', focused, month }, commands: focus, result: 'accepted' };
		}
		case 'moving': {
			return {
				state: kept ? { kind: 'moving', focused, month, from: state.from } : { kind: 'arriving', focused, month },
				commands: focus,
				result: 'accepted',
			};
		}
	}
}

export function brnCalendarWantedBeyond<D>(
	state: { readonly focused: D; readonly on: D },
	context: BrnCalendarContext<D>,
): D {
	return context.month !== null && brnCalendarShows(context, brnCalendarNearestMonth(context, context.month), state.on)
		? state.on
		: state.focused;
}

function monthInput<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine': {
			return brnCalendarIgnored(state);
		}
		case 'resting':
		case 'active':
		case 'arriving':
		case 'moving': {
			return brnCalendarMonthReplaced(state, context, state.focused);
		}
		case 'beyond': {
			return brnCalendarMonthReplaced(state, context, brnCalendarWantedBeyond(state, context));
		}
	}
}

function pressSource<D>(state: BrnCalendarDaysState<D>, place: BrnCalendarPlace<D>): BrnCalendarFocusSource<D> {
	const source = brnCalendarFocusSource(state, place);
	switch (source.kind) {
		case 'outside':
		case 'unknown': {
			return { kind: 'unknown' };
		}
		case 'on':
		case 'beyond': {
			return source;
		}
	}
}

function selecting<D, Cause>(
	context: BrnCalendarContext<D>,
	date: D,
	reason: BrnCalendarChangeReason,
	cause: Cause,
): readonly BrnCalendarCommand<D, Cause>[] {
	if (context.readOnly) return [];
	const picked = brnCalendarPicking(context.dates, context.preserveTime, date);
	const selection = brnCalendarSelect(context, context.selection, date, picked);
	return selection === null ? [{ type: 'report-kept', cause }] : [{ type: 'propose-change', selection, reason, cause }];
}

function pickedAndMoved<D, Cause>(
	picking: readonly BrnCalendarCommand<D, Cause>[],
	moving: readonly BrnCalendarCommand<D, Cause>[],
): readonly BrnCalendarCommand<D, Cause>[] {
	return [
		...moving.filter(({ type }) => type === 'focus-day'),
		...picking,
		...moving.filter(({ type }) => type !== 'focus-day'),
	];
}

function keyOrigin<D>(state: BrnCalendarDaysState<D>, context: BrnCalendarContext<D>, date: D): D {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving':
		case 'beyond': {
			return date;
		}
		case 'moving': {
			return brnCalendarSameDay(context.dates, date, state.from) ? state.focused : date;
		}
	}
}

function keyBeyond<D>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	from: D,
	focused: D,
): boolean {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving':
		case 'moving': {
			return brnCalendarSameDay(context.dates, from, focused) && brnCalendarFocusBeyond(context, place, from);
		}
		case 'beyond': {
			return true;
		}
	}
}

function keyMoved<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	from: D,
	focused: D,
): BrnCalendarStep<D, Cause> {
	const month = brnCalendarWindow(context, place.month, focused);
	const kind = keyBeyond(state, context, place, from, focused) ? 'beyond' : 'on';
	return brnCalendarMoved(context, place, focused, month, { kind, date: from });
}

function keyPressed<D, Cause>(
	state: BrnCalendarDaysState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'key-pressed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return brnCalendarIgnored(state);
	if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
		return { state, commands: [{ type: 'prevent-default', cause: event.cause }], result: 'ignored' };
	}
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const origin = keyOrigin(state, context, event.date);
	if (event.modifiers.length === 0 && (event.key === 'Enter' || event.key === ' ')) {
		if (brnCalendarDayDisabled(context, origin)) return brnCalendarIgnored(state);
		const focused = brnCalendarReach(context, place, origin);
		const moved = keyMoved<D, Cause>(state, context, place, event.date, focused);
		return {
			state: moved.state,
			commands: [
				{ type: 'prevent-default', cause: event.cause },
				...pickedAndMoved(selecting(context, origin, 'keyboard', event.cause), moved.commands),
			],
			result: 'accepted',
		};
	}
	const move = brnCalendarKeyMove(context, event.key, event.modifiers, origin, event.direction);
	if (move === null) return brnCalendarIgnored(state);
	const focused = brnCalendarReach(
		context,
		place,
		brnCalendarResolve(move.limits, move.target, move.step) ?? dates.startOfDay(origin),
	);
	const moved = keyMoved<D, Cause>(state, context, place, event.date, focused);
	return {
		state: moved.state,
		commands: [{ type: 'prevent-default', cause: event.cause }, ...moved.commands],
		result: 'accepted',
	};
}

export function brnCalendarDaysStep<D, Cause>(
	state: BrnCalendarDaysState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (event.type) {
		case 'day-focused': {
			return brnCalendarDayFocused(state, context, dates.startOfDay(event.date));
		}
		case 'days-blurred': {
			return brnCalendarDaysBlurred(state);
		}
		case 'day-focus-missed': {
			return brnCalendarDayFocusMissed(state, context, event.date, event.focus);
		}
		case 'time-zone-input': {
			return brnCalendarZoneChanged(state, event.previous, context);
		}
		case 'month-input': {
			return monthInput(state, context);
		}
		case 'key-pressed': {
			return keyPressed(state, event, context);
		}
		case 'day-pressed': {
			if (brnCalendarDayDisabled(context, event.date)) return brnCalendarIgnored(state);
			const place = brnCalendarPlace(state, context);
			const focused = brnCalendarReach(context, place, event.date);
			const moved = brnCalendarMoved<D, Cause>(
				context,
				place,
				focused,
				brnCalendarWindow(context, place.month, focused),
				pressSource(state, place),
			);
			return {
				state: moved.state,
				commands: pickedAndMoved(selecting(context, event.date, 'day-press', event.cause), moved.commands),
				result: 'accepted',
			};
		}
		case 'previous-month-pressed': {
			return brnCalendarMonthStepped(state, context, -1);
		}
		case 'next-month-pressed': {
			return brnCalendarMonthStepped(state, context, 1);
		}
		case 'month-picked': {
			return brnCalendarMonthPicked(state, context, event.position, (shown) =>
				dates.set(shown, { month: event.month }),
			);
		}
		case 'year-picked': {
			return brnCalendarMonthPicked(state, context, event.position, (shown) =>
				brnCalendarInYear(dates, shown, event.year),
			);
		}
		case 'view-opened': {
			return brnCalendarViewOpened(state, context, event.view);
		}
		case 'view-closed':
		case 'month-cell-pressed':
		case 'year-cell-pressed':
		case 'cell-focused':
		case 'cell-key-pressed': {
			return brnCalendarIgnored(state);
		}
	}
}
