import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarDaysStep, brnCalendarWantedBeyond } from './brn-calendar-day-steps';
import { brnCalendarFocusMissed } from './brn-calendar-missing';
import type {
	BrnCalendarAskingState,
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarPlacedDaysState,
	BrnCalendarStep,
} from './brn-calendar-model';
import {
	brnCalendarFocusBeyond,
	brnCalendarNearestMonth,
	brnCalendarPlace,
	brnCalendarShows,
} from './brn-calendar-place';
import { brnCalendarMonthReplaced } from './brn-calendar-replaced';
import { brnCalendarChangeSettled } from './brn-calendar-settling';
import { brnCalendarIgnored } from './brn-calendar-view-steps';
import { brnCalendarZoneChanged } from './brn-calendar-zone';

function waiting<D>(state: BrnCalendarAskingState<D>): BrnCalendarPlacedDaysState<D> {
	switch (state.kind) {
		case 'resting-asking': {
			return { kind: 'resting', focused: state.focused, month: state.month };
		}
		case 'active-asking': {
			return { kind: 'active', focused: state.focused, month: state.month };
		}
		case 'arriving-asking': {
			return { kind: 'arriving', focused: state.focused, month: state.month };
		}
		case 'beyond-asking': {
			return { kind: 'beyond', focused: state.focused, month: state.month, on: state.on };
		}
		case 'moving-asking': {
			return { kind: 'moving', focused: state.focused, month: state.month, from: state.from };
		}
	}
}

function arriving<D, Cause>(
	state: BrnCalendarAskingState<D>,
	date: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> | null {
	switch (state.kind) {
		case 'resting-asking':
		case 'active-asking':
		case 'beyond-asking': {
			return null;
		}
		case 'arriving-asking':
		case 'moving-asking': {
			return brnCalendarSameDay(context.dates, state.focused, date)
				? {
						state: { kind: 'active-asking', focused: state.focused, month: state.month, asked: state.asked },
						commands: [],
						result: 'accepted',
					}
				: null;
		}
	}
}

function blurring<D, Cause>(state: BrnCalendarAskingState<D>): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'resting-asking': {
			return brnCalendarIgnored(state);
		}
		case 'active-asking':
		case 'arriving-asking':
		case 'beyond-asking':
		case 'moving-asking': {
			return {
				state: { kind: 'resting-asking', focused: state.focused, month: state.month, asked: state.asked },
				commands: [],
				result: 'accepted',
			};
		}
	}
}

function focusedBeyond<D, Cause>(
	state: BrnCalendarAskingState<D>,
	date: D,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> | null {
	const { focused, month } = brnCalendarPlace(state, context);
	if (!brnCalendarFocusBeyond(context, { focused, month }, date)) return null;
	const beyond: BrnCalendarStep<D, Cause> = {
		state: { kind: 'beyond-asking', focused, month, asked: state.asked, on: context.dates.startOfDay(date) },
		commands: [],
		result: 'accepted',
	};
	switch (state.kind) {
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking': {
			return beyond;
		}
		case 'beyond-asking': {
			return brnCalendarSameDay(context.dates, state.on, date) ? brnCalendarIgnored(state) : beyond;
		}
		case 'moving-asking': {
			return brnCalendarIgnored(state);
		}
	}
}

function wanted<D>(state: BrnCalendarAskingState<D>, context: BrnCalendarContext<D>): D {
	if (answered(state, context)) return state.asked;
	switch (state.kind) {
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
		case 'moving-asking': {
			return state.focused;
		}
		case 'beyond-asking': {
			return brnCalendarWantedBeyond(state, context);
		}
	}
}

function missing<D, Cause>(
	state: BrnCalendarAskingState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'day-focus-missed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'resting-asking':
		case 'active-asking':
		case 'beyond-asking': {
			return brnCalendarIgnored(state);
		}
		case 'arriving-asking':
		case 'moving-asking': {
			return brnCalendarSameDay(context.dates, state.focused, event.date)
				? brnCalendarFocusMissed(state, context, event.focus)
				: brnCalendarIgnored(state);
		}
	}
}

function answered<D>(state: BrnCalendarAskingState<D>, context: BrnCalendarContext<D>): boolean {
	return (
		context.month !== null && brnCalendarShows(context, brnCalendarNearestMonth(context, context.month), state.asked)
	);
}

function pending<D, Cause>(
	state: BrnCalendarAskingState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const step = brnCalendarDaysStep<D, Cause>(waiting(state), event, context);
	switch (step.result) {
		case 'ignored': {
			return { state, commands: step.commands, result: 'ignored' };
		}
		case 'accepted': {
			return step;
		}
	}
}

export function brnCalendarAskingStep<D, Cause>(
	state: BrnCalendarAskingState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (event.type) {
		case 'change-settled': {
			return brnCalendarChangeSettled(state, event, context);
		}
		case 'time-zone-input': {
			return brnCalendarZoneChanged(state, event.previous, context);
		}
		case 'month-input': {
			return brnCalendarMonthReplaced(waiting(state), context, wanted(state, context));
		}
		case 'day-focused': {
			return (
				arriving(state, event.date, context) ??
				focusedBeyond(state, event.date, context) ??
				pending(state, event, context)
			);
		}
		case 'days-blurred': {
			return blurring(state);
		}
		case 'day-focus-missed': {
			return missing(state, event, context);
		}
		case 'key-pressed':
		case 'day-pressed':
		case 'previous-month-pressed':
		case 'next-month-pressed':
		case 'month-picked':
		case 'year-picked':
		case 'view-opened':
		case 'view-closed':
		case 'month-cell-pressed':
		case 'year-cell-pressed':
		case 'cell-focused':
		case 'cell-key-pressed': {
			return pending(state, event, context);
		}
	}
}
