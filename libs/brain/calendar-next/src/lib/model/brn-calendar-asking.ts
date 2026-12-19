import { brnCalendarDaysStep } from './brn-calendar-day-steps';
import type {
	BrnCalendarAskingState,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarNearestMonth, brnCalendarShows } from './brn-calendar-place';
import { brnCalendarIgnored } from './brn-calendar-view-steps';

function settled<D>(state: BrnCalendarAskingState<D>, focused: D): BrnCalendarDaysState<D> {
	switch (state.kind) {
		case 'resting-asking': {
			return { kind: 'resting', focused, month: state.month };
		}
		case 'active-asking': {
			return { kind: 'active', focused, month: state.month };
		}
	}
}

function answered<D>(state: BrnCalendarAskingState<D>, context: BrnCalendarContext<D>): boolean {
	return (
		context.month !== null && brnCalendarShows(context, brnCalendarNearestMonth(context, context.month), state.asked)
	);
}

export function brnCalendarAskingStep<D, Cause>(
	state: BrnCalendarAskingState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (event.type) {
		case 'month-input': {
			const focused = answered(state, context) ? state.asked : state.focused;
			return brnCalendarDaysStep(settled(state, focused), event, context);
		}
		case 'day-focused':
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
			const step = brnCalendarDaysStep<D, Cause>(settled(state, state.focused), event, context);
			switch (step.result) {
				case 'ignored': {
					return brnCalendarIgnored(state);
				}
				case 'accepted': {
					return step;
				}
			}
		}
	}
}
