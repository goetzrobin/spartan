import { brnCalendarAskingStep } from './brn-calendar-asking';
import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarDaysStep } from './brn-calendar-day-steps';
import { brnCalendarReaching } from './brn-calendar-missing';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarAdopted, brnCalendarPlace } from './brn-calendar-place';
import { brnCalendarProposedLast } from './brn-calendar-settling';
import { brnCalendarPickingStep } from './brn-calendar-view-steps';

function stepped<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving':
		case 'beyond':
		case 'moving': {
			return brnCalendarDaysStep(state, event, context);
		}
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
		case 'beyond-asking':
		case 'moving-asking': {
			return brnCalendarAskingStep(state, event, context);
		}
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return brnCalendarPickingStep(state, event, context);
		}
	}
}

function placing<D, Cause>(
	state: BrnCalendarState<D>,
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine': {
			return step;
		}
		case 'resting':
		case 'active':
		case 'arriving':
		case 'beyond':
		case 'moving':
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
		case 'beyond-asking':
		case 'moving-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			const { dates } = context;
			const { focused, month } = brnCalendarPlace(step.state, context);
			const has = (type: BrnCalendarCommand<D, Cause>['type']): boolean =>
				step.commands.some((command) => command.type === type);
			const day = !has('emit-focused-change') && !brnCalendarSameDay(dates, state.focused, focused);
			const other =
				!has('emit-month-change') && context.month === null && !brnCalendarSameDay(dates, state.month, month);
			return {
				state: step.state,
				commands: [
					...step.commands,
					...(day ? [{ type: 'emit-focused-change', date: focused } as const] : []),
					...(other ? [{ type: 'emit-month-change', month } as const] : []),
				],
				result: step.result,
			};
		}
	}
}

function keptPlace<D>(
	before: BrnCalendarState<D>,
	after: BrnCalendarState<D>,
	{ dates }: BrnCalendarContext<D>,
): boolean {
	return (
		before.kind !== 'pristine' &&
		after.kind !== 'pristine' &&
		brnCalendarSameDay(dates, before.focused, after.focused) &&
		brnCalendarSameDay(dates, before.month, after.month)
	);
}

function announced<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (event.type) {
		case 'month-input': {
			return placing(state, step, context);
		}
		case 'day-focused':
		case 'day-pressed':
		case 'view-opened': {
			return keptPlace(state, step.state, context) ? step : placing(state, step, context);
		}
		case 'change-settled':
		case 'time-zone-input':
		case 'days-blurred':
		case 'day-focus-missed':
		case 'key-pressed':
		case 'previous-month-pressed':
		case 'next-month-pressed':
		case 'month-picked':
		case 'year-picked':
		case 'view-closed':
		case 'month-cell-pressed':
		case 'year-cell-pressed':
		case 'cell-focused':
		case 'cell-key-pressed': {
			return step;
		}
	}
}

function entering<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarState<D> {
	switch (event.type) {
		case 'change-settled':
		case 'month-input':
		case 'time-zone-input': {
			return state;
		}
		case 'day-focused':
		case 'days-blurred':
		case 'day-focus-missed':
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
			return brnCalendarAdopted(state, context);
		}
	}
}

export function nextBrnCalendarState<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const step = stepped(entering(state, event, context), event, context);
	switch (step.result) {
		case 'ignored': {
			return { state, commands: step.commands, result: step.result };
		}
		case 'accepted': {
			return brnCalendarProposedLast(brnCalendarReaching(announced(state, event, step, context), context));
		}
	}
}
