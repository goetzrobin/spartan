import { brnCalendarResolve } from './brn-calendar-availability';
import { brnCalendarSameDay } from './brn-calendar-dates';
import {
	brnCalendarFocusing,
	type BrnCalendarFocusSource,
	brnCalendarFocusSource,
	brnCalendarMoved,
} from './brn-calendar-focusing';
import { brnCalendarKeyMove } from './brn-calendar-keys';
import { brnCalendarFocusMissed } from './brn-calendar-missing';
import type {
	BrnCalendarChangeReason,
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarFocusSeen,
	BrnCalendarPlacedDaysState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarMonthPicked, brnCalendarMonthStepped } from './brn-calendar-month-steps';
import {
	brnCalendarFocusBeyond,
	type BrnCalendarPlace,
	brnCalendarPlace,
	brnCalendarReach,
	brnCalendarWindow,
} from './brn-calendar-place';
import { brnCalendarPicking, brnCalendarSelect } from './brn-calendar-selection';
import { brnCalendarIgnored, brnCalendarViewOpened } from './brn-calendar-view-steps';
import { brnCalendarDayDisabled } from './brn-calendar-views';
import { brnCalendarZoneChanged } from './brn-calendar-zone';

function blurred<D, Cause>(state: BrnCalendarDaysState<D>): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return brnCalendarIgnored(state);
		}
		case 'active':
		case 'arriving':
		case 'moving': {
			return {
				state: { kind: 'resting', focused: state.focused, month: state.month },
				commands: [],
				result: 'accepted',
			};
		}
	}
}

function dayFocused<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	focused: D,
): BrnCalendarStep<D, Cause> {
	const place = brnCalendarPlace(state, context);
	if (brnCalendarFocusBeyond(context, place, focused)) {
		return state.kind === 'moving' ? brnCalendarIgnored(state) : blurred(state);
	}
	if (!brnCalendarSameDay(context.dates, brnCalendarReach(context, place, focused), focused)) {
		return brnCalendarIgnored(state);
	}
	const arrived = brnCalendarMoved<D, Cause>(context, place, focused, place.month, { kind: 'on', date: focused });
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'arriving': {
			return arrived;
		}
		case 'active': {
			return brnCalendarSameDay(context.dates, state.focused, focused) ? brnCalendarIgnored(state) : arrived;
		}
		case 'moving': {
			return brnCalendarSameDay(context.dates, state.focused, focused) ? arrived : brnCalendarIgnored(state);
		}
	}
}

function missed<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	date: D,
	focus: BrnCalendarFocusSeen<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active': {
			return brnCalendarIgnored(state);
		}
		case 'arriving':
		case 'moving': {
			return brnCalendarSameDay(context.dates, state.focused, date)
				? brnCalendarFocusMissed(state, context, focus)
				: brnCalendarIgnored(state);
		}
	}
}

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
		case 'arriving': {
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
	}
}

function pressSource<D>(state: BrnCalendarDaysState<D>, place: BrnCalendarPlace<D>): BrnCalendarFocusSource<D> {
	const source = brnCalendarFocusSource(state, place);
	switch (source.kind) {
		case 'outside':
		case 'unknown': {
			return { kind: 'unknown' };
		}
		case 'on': {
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
	return selection === null ? [] : [{ type: 'propose-change', selection, reason, cause }];
}

function keyOrigin<D>(state: BrnCalendarDaysState<D>, context: BrnCalendarContext<D>, date: D): D {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving': {
			return date;
		}
		case 'moving': {
			return brnCalendarSameDay(context.dates, date, state.from) ? state.focused : date;
		}
	}
}

function keyPressed<D, Cause>(
	state: BrnCalendarDaysState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'key-pressed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return brnCalendarIgnored(state);
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const origin = keyOrigin(state, context, event.date);
	if (event.modifiers.length === 0 && (event.key === 'Enter' || event.key === ' ')) {
		if (brnCalendarDayDisabled(context, origin)) return brnCalendarIgnored(state);
		const focused = brnCalendarReach(context, place, origin);
		const moved = brnCalendarMoved<D, Cause>(
			context,
			place,
			focused,
			brnCalendarWindow(context, place.month, focused),
			{
				kind: 'on',
				date: event.date,
			},
		);
		return {
			state: moved.state,
			commands: [
				{ type: 'prevent-default', cause: event.cause },
				...selecting(context, origin, 'keyboard', event.cause),
				...moved.commands,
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
	const moved = brnCalendarMoved<D, Cause>(context, place, focused, brnCalendarWindow(context, place.month, focused), {
		kind: 'on',
		date: event.date,
	});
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
			return dayFocused(state, context, dates.startOfDay(event.date));
		}
		case 'days-blurred': {
			return blurred(state);
		}
		case 'day-focus-missed': {
			return missed(state, context, event.date, event.focus);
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
				commands: [...selecting(context, event.date, 'day-press', event.cause), ...moved.commands],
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
			return brnCalendarMonthPicked(state, context, event.position, (shown) => dates.set(shown, { year: event.year }));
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
