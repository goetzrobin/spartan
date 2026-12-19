import { brnCalendarMonthStart, brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarDaysStep } from './brn-calendar-day-steps';
import type {
	BrnCalendarAskingState,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarFocusDebt,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarNearestMonth, brnCalendarPlace, brnCalendarShows } from './brn-calendar-place';
import { brnCalendarIgnored } from './brn-calendar-view-steps';

function answering<D>(state: BrnCalendarAskingState<D>, focused: D): BrnCalendarDaysState<D> {
	switch (state.kind) {
		case 'resting-asking': {
			return { kind: 'resting', focused, month: state.month };
		}
		case 'active-asking':
		case 'moving-asking': {
			return { kind: 'active', focused, month: state.month };
		}
	}
}

function waiting<D>(state: BrnCalendarAskingState<D>): BrnCalendarDaysState<D> {
	switch (state.kind) {
		case 'resting-asking': {
			return { kind: 'resting', focused: state.focused, month: state.month };
		}
		case 'active-asking': {
			return { kind: 'active', focused: state.focused, month: state.month };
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
		case 'active-asking': {
			return null;
		}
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

function answered<D>(state: BrnCalendarAskingState<D>, context: BrnCalendarContext<D>): boolean {
	return (
		context.month !== null && brnCalendarShows(context, brnCalendarNearestMonth(context, context.month), state.asked)
	);
}

function debt<D>(state: BrnCalendarAskingState<D>): BrnCalendarFocusDebt {
	switch (state.kind) {
		case 'resting-asking': {
			return state.focus;
		}
		case 'active-asking':
		case 'moving-asking': {
			return 'none';
		}
	}
}

function paying<D, Cause>(
	state: BrnCalendarAskingState<D>,
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { focused } = brnCalendarPlace(step.state, context);
	switch (debt(state)) {
		case 'none': {
			return step;
		}
		case 'owed': {
			return {
				state: step.state,
				commands: [
					...step.commands,
					{ type: 'focus-day', date: focused, month: brnCalendarMonthStart(context.dates, focused) },
				],
				result: step.result,
			};
		}
	}
}

function landing<D, Cause>(
	state: BrnCalendarAskingState<D>,
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const paid = paying(state, step, context);
	const { focused } = brnCalendarPlace(step.state, context);
	return {
		state: paid.state,
		commands: [...paid.commands, { type: 'emit-focused-change', date: focused }],
		result: paid.result,
	};
}

function pending<D, Cause>(
	state: BrnCalendarAskingState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const step = brnCalendarDaysStep<D, Cause>(waiting(state), event, context);
	switch (step.result) {
		case 'ignored': {
			return brnCalendarIgnored(state);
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
		case 'month-input': {
			return answered(state, context)
				? landing(state, brnCalendarDaysStep(answering(state, state.asked), event, context), context)
				: paying(state, brnCalendarDaysStep(answering(state, state.focused), event, context), context);
		}
		case 'day-focused': {
			return arriving(state, event.date, context) ?? pending(state, event, context);
		}
		case 'days-blurred':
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
