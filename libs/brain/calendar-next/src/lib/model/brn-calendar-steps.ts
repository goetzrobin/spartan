import type { BrnModifierKey, BrnTextDirection } from '@spartan-ng/brain/core';
import {
	type BrnCalendarLimits,
	type BrnCalendarSearchStep,
	brnCalendarNearestEnabledInMonth,
	brnCalendarResolve,
	brnCalendarWithin,
} from './brn-calendar-availability';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	BRN_CALENDAR_MONTHS_PER_YEAR,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarShiftDays,
	brnCalendarShiftMonthStart,
	brnCalendarShiftMonths,
} from './brn-calendar-dates';
import type {
	BrnCalendarChangeReason,
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarSelect } from './brn-calendar-selection';
import {
	brnCalendarDayDisabled,
	brnCalendarPlace,
	brnCalendarStepTarget,
	brnCalendarWindow,
} from './brn-calendar-views';

interface Move<D> {
	readonly target: D;
	readonly step: BrnCalendarSearchStep;
	readonly limits: BrnCalendarLimits<D>;
}

function ignored<D, Cause>(state: BrnCalendarState<D>): BrnCalendarStep<D, Cause> {
	return { state, commands: [], result: 'ignored' };
}

function focusing<D, Cause>(context: BrnCalendarContext<D>, date: D): BrnCalendarCommand<D, Cause> {
	return { type: 'focus-day', date, month: brnCalendarMonthStart(context.dates, date) };
}

function travelling<D>(context: BrnCalendarContext<D>, focused: D, month: D, from: D): BrnCalendarState<D> {
	return brnCalendarSameDay(context.dates, focused, from)
		? { kind: 'active', focused, month }
		: { kind: 'moving', focused, month, from: context.dates.startOfDay(from) };
}

function shown<D, Cause>(
	state: BrnCalendarState<D>,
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

function blurred<D, Cause>(state: BrnCalendarState<D>): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return ignored(state);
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

function moveOf<D>(
	context: BrnCalendarContext<D>,
	key: string,
	modifiers: readonly BrnModifierKey[],
	date: D,
	direction: BrnTextDirection,
): Move<D> | null {
	const { dates } = context;
	const forward: BrnCalendarSearchStep = direction === 'rtl' ? -1 : 1;
	const shifted = modifiers.length === 1 && modifiers[0] === 'Shift';
	if (modifiers.length > 0 && !(shifted && (key === 'PageUp' || key === 'PageDown'))) return null;
	const month = brnCalendarWithin(context, brnCalendarMonthStart(dates, date), brnCalendarMonthEnd(dates, date));
	switch (key) {
		case 'ArrowRight': {
			return { target: brnCalendarShiftDays(dates, date, forward), step: forward, limits: context };
		}
		case 'ArrowLeft': {
			return { target: brnCalendarShiftDays(dates, date, -forward), step: forward === 1 ? -1 : 1, limits: context };
		}
		case 'ArrowDown': {
			return { target: brnCalendarShiftDays(dates, date, BRN_CALENDAR_DAYS_PER_WEEK), step: 1, limits: context };
		}
		case 'ArrowUp': {
			return { target: brnCalendarShiftDays(dates, date, -BRN_CALENDAR_DAYS_PER_WEEK), step: -1, limits: context };
		}
		case 'Home': {
			return { target: brnCalendarMonthStart(dates, date), step: 1, limits: month };
		}
		case 'End': {
			return { target: brnCalendarMonthEnd(dates, date), step: -1, limits: month };
		}
		case 'PageUp': {
			const target = brnCalendarShiftMonths(dates, date, shifted ? -BRN_CALENDAR_MONTHS_PER_YEAR : -1);
			return { target, step: -1, limits: context };
		}
		case 'PageDown': {
			const target = brnCalendarShiftMonths(dates, date, shifted ? BRN_CALENDAR_MONTHS_PER_YEAR : 1);
			return { target, step: 1, limits: context };
		}
	}
	return null;
}

function selecting<D, Cause>(
	context: BrnCalendarContext<D>,
	date: D,
	reason: BrnCalendarChangeReason,
	cause: Cause,
): readonly BrnCalendarCommand<D, Cause>[] {
	if (context.readOnly) return [];
	const selection = brnCalendarSelect(context.dates, context.selection, context.dates.startOfDay(date));
	return selection === null ? [] : [{ type: 'propose-change', selection, reason, cause }];
}

function keyOrigin<D>(state: BrnCalendarState<D>, context: BrnCalendarContext<D>, date: D): D {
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
	state: BrnCalendarState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'key-pressed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return ignored(state);
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const origin = keyOrigin(state, context, event.date);
	if (event.modifiers.length === 0 && (event.key === 'Enter' || event.key === ' ')) {
		if (brnCalendarDayDisabled(context, origin)) return ignored(state);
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
	const move = moveOf(context, event.key, event.modifiers, origin, event.direction);
	if (move === null) return ignored(state);
	const focused = brnCalendarResolve(move.limits, move.target, move.step) ?? dates.startOfDay(origin);
	return {
		state: travelling(context, focused, brnCalendarWindow(context, place.month, focused), event.date),
		commands: [{ type: 'prevent-default', cause: event.cause }, focusing(context, focused)],
		result: 'accepted',
	};
}

function monthStepped<D, Cause>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): BrnCalendarStep<D, Cause> {
	const place = brnCalendarPlace(state, context);
	const focused = brnCalendarStepTarget(context, place, step);
	if (focused === null) return ignored(state);
	const month = brnCalendarShiftMonthStart(context.dates, place.month, step);
	return shown(state, context, focused, brnCalendarWindow(context, month, focused));
}

function monthPicked<D, Cause>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	position: number,
	pick: (shown: D) => D,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return ignored(state);
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const picked = brnCalendarMonthStart(dates, pick(brnCalendarShiftMonthStart(dates, place.month, position)));
	const focused = brnCalendarNearestEnabledInMonth(context, picked, dates.getDate(place.focused));
	if (focused === null) return ignored(state);
	return shown(state, context, focused, brnCalendarShiftMonthStart(dates, picked, -position));
}

function stepped<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (event.type) {
		case 'day-focused': {
			const place = brnCalendarPlace(state, context);
			const focused = dates.startOfDay(event.date);
			if (state.kind === 'active' && brnCalendarSameDay(dates, state.focused, focused)) return ignored(state);
			return {
				state: { kind: 'active', focused, month: brnCalendarWindow(context, place.month, focused) },
				commands: [],
				result: 'accepted',
			};
		}
		case 'days-blurred': {
			return blurred(state);
		}
		case 'key-pressed': {
			return keyPressed(state, event, context);
		}
		case 'day-pressed': {
			if (brnCalendarDayDisabled(context, event.date)) return ignored(state);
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
