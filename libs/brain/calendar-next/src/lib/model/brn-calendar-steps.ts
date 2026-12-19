import {
	type BrnCalendarSearchStep,
	brnCalendarNearestEnabledInMonth,
	brnCalendarResolve,
} from './brn-calendar-availability';
import { brnCalendarMonthStart, brnCalendarSameDay, brnCalendarShiftMonthStart } from './brn-calendar-dates';
import { brnCalendarKeyMove } from './brn-calendar-keys';
import type {
	BrnCalendarChangeReason,
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarPickedDate, brnCalendarSelect } from './brn-calendar-selection';
import { brnCalendarIgnored, brnCalendarPickingStep, brnCalendarViewOpened } from './brn-calendar-view-steps';
import {
	brnCalendarDayDisabled,
	brnCalendarNearestMonth,
	brnCalendarPlace,
	brnCalendarStepTarget,
	brnCalendarWindow,
} from './brn-calendar-views';

function focusing<D, Cause>(context: BrnCalendarContext<D>, date: D): BrnCalendarCommand<D, Cause> {
	return { type: 'focus-day', date, month: brnCalendarMonthStart(context.dates, date) };
}

function travelling<D>(context: BrnCalendarContext<D>, focused: D, month: D, from: D): BrnCalendarState<D> {
	return brnCalendarSameDay(context.dates, focused, from)
		? { kind: 'active', focused, month }
		: { kind: 'moving', focused, month, from: context.dates.startOfDay(from) };
}

function shown<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	focused: D,
	month: D,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return { state: { kind: 'resting', focused, month }, commands: [], result: 'accepted' };
		}
		case 'active': {
			return {
				state: { kind: 'active', focused, month },
				commands: [focusing(context, focused)],
				result: 'accepted',
			};
		}
		case 'moving': {
			return {
				state: travelling(context, focused, month, state.from),
				commands: [focusing(context, focused)],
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
	const arrived: BrnCalendarStep<D, Cause> = {
		state: {
			kind: 'active',
			focused,
			month: brnCalendarWindow(context, brnCalendarPlace(state, context).month, focused),
		},
		commands: [],
		result: 'accepted',
	};
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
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

function blurred<D, Cause>(state: BrnCalendarDaysState<D>): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return brnCalendarIgnored(state);
		}
		case 'active':
		case 'moving': {
			return {
				state: { kind: 'resting', focused: state.focused, month: state.month },
				commands: [],
				result: 'accepted',
			};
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
	const picked = brnCalendarPickedDate(context.dates, context.selection, context.preserveTime, date);
	const selection = brnCalendarSelect(context.dates, context.selection, picked);
	return selection === null ? [] : [{ type: 'propose-change', selection, reason, cause }];
}

function keyOrigin<D>(state: BrnCalendarDaysState<D>, context: BrnCalendarContext<D>, date: D): D {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active': {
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
		const focused = dates.startOfDay(origin);
		return {
			state: travelling(context, focused, brnCalendarWindow(context, place.month, focused), event.date),
			commands: [
				{ type: 'prevent-default', cause: event.cause },
				...selecting(context, origin, 'keyboard', event.cause),
			],
			result: 'accepted',
		};
	}
	const move = brnCalendarKeyMove(context, event.key, event.modifiers, origin, event.direction);
	if (move === null) return brnCalendarIgnored(state);
	const focused = brnCalendarResolve(move.limits, move.target, move.step) ?? dates.startOfDay(origin);
	return {
		state: travelling(context, focused, brnCalendarWindow(context, place.month, focused), event.date),
		commands: [{ type: 'prevent-default', cause: event.cause }, focusing(context, focused)],
		result: 'accepted',
	};
}

function monthStepped<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): BrnCalendarStep<D, Cause> {
	const place = brnCalendarPlace(state, context);
	const focused = brnCalendarStepTarget(context, place, step);
	if (focused === null) return brnCalendarIgnored(state);
	const month = brnCalendarShiftMonthStart(context.dates, place.month, step);
	return shown(state, context, focused, brnCalendarWindow(context, month, focused));
}

function monthPicked<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	position: number,
	pick: (shown: D) => D,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return brnCalendarIgnored(state);
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const picked = brnCalendarMonthStart(dates, pick(brnCalendarShiftMonthStart(dates, place.month, position)));
	const target = brnCalendarNearestMonth(context, picked);
	const focused = brnCalendarNearestEnabledInMonth(context, target, dates.getDate(place.focused));
	if (focused === null) return brnCalendarIgnored(state);
	const first = brnCalendarNearestMonth(context, brnCalendarShiftMonthStart(dates, picked, -position));
	return shown(state, context, focused, brnCalendarWindow(context, first, focused));
}

function daysStepped<D, Cause>(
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
		case 'key-pressed': {
			return keyPressed(state, event, context);
		}
		case 'day-pressed': {
			if (brnCalendarDayDisabled(context, event.date)) return brnCalendarIgnored(state);
			const place = brnCalendarPlace(state, context);
			const focused = dates.startOfDay(event.date);
			return {
				state: { kind: 'active', focused, month: brnCalendarWindow(context, place.month, focused) },
				commands: [...selecting(context, event.date, 'day-press', event.cause), focusing(context, focused)],
				result: 'accepted',
			};
		}
		case 'previous-month-pressed': {
			return monthStepped(state, context, -1);
		}
		case 'next-month-pressed': {
			return monthStepped(state, context, 1);
		}
		case 'month-picked': {
			return monthPicked(state, context, event.position, (shown) => dates.set(shown, { month: event.month }));
		}
		case 'year-picked': {
			return monthPicked(state, context, event.position, (shown) => dates.set(shown, { year: event.year }));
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

function stepped<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'moving': {
			return daysStepped(state, event, context);
		}
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return brnCalendarPickingStep(state, event, context);
		}
	}
}

export function nextBrnCalendarState<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const step = stepped(state, event, context);
	const before = brnCalendarPlace(state, context);
	const after = brnCalendarPlace(step.state, context);
	const announced: BrnCalendarCommand<D, Cause>[] = [];
	if (!brnCalendarSameDay(context.dates, before.focused, after.focused)) {
		announced.push({ type: 'emit-focused-change', date: after.focused });
	}
	if (!brnCalendarSameDay(context.dates, before.month, after.month)) {
		announced.push({ type: 'emit-month-change', month: after.month });
	}
	return announced.length === 0 ? step : { ...step, commands: [...step.commands, ...announced] };
}
