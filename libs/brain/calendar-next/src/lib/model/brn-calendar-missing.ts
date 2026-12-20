import { brnCalendarUnavailable } from './brn-calendar-availability';
import type { BrnCalendarCommand, BrnCalendarContext, BrnCalendarState, BrnCalendarStep } from './brn-calendar-model';
import { brnCalendarShows } from './brn-calendar-place';

function disabled<D>(context: BrnCalendarContext<D>, date: D): boolean {
	return context.disabled || brnCalendarUnavailable(context, date);
}

function stillOn<D>(context: BrnCalendarContext<D>, month: D, from: D, focusInDays: boolean): boolean {
	return focusInDays && brnCalendarShows(context, month, from) && !disabled(context, from);
}

export function brnCalendarFocusMissed<D, Cause>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	focusInDays: boolean,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'resting-asking':
		case 'active-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return { state, commands: [], result: 'ignored' };
		}
		case 'arriving': {
			return {
				state: { kind: 'resting', focused: state.focused, month: state.month },
				commands: [],
				result: 'accepted',
			};
		}
		case 'arriving-asking': {
			return {
				state: { kind: 'resting-asking', focused: state.focused, month: state.month, asked: state.asked },
				commands: [],
				result: 'accepted',
			};
		}
		case 'moving': {
			return stillOn(context, state.month, state.from, focusInDays)
				? {
						state: { kind: 'active', focused: state.from, month: state.month },
						commands: [{ type: 'emit-focused-change', date: state.from }],
						result: 'accepted',
					}
				: { state: { kind: 'resting', focused: state.focused, month: state.month }, commands: [], result: 'accepted' };
		}
		case 'moving-asking': {
			return stillOn(context, state.month, state.from, focusInDays)
				? {
						state: { kind: 'active-asking', focused: state.from, month: state.month, asked: state.asked },
						commands: [{ type: 'emit-focused-change', date: state.from }],
						result: 'accepted',
					}
				: {
						state: { kind: 'resting-asking', focused: state.focused, month: state.month, asked: state.asked },
						commands: [],
						result: 'accepted',
					};
		}
	}
}

function unreachable<D, Cause>(command: BrnCalendarCommand<D, Cause>, context: BrnCalendarContext<D>): boolean {
	switch (command.type) {
		case 'focus-day': {
			return disabled(context, command.date);
		}
		case 'focus-cell':
		case 'propose-change':
		case 'prevent-default':
		case 'emit-focused-change':
		case 'emit-month-change':
		case 'emit-nav-click': {
			return false;
		}
	}
}

export function brnCalendarReaching<D, Cause>(
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const reachable = step.commands.filter((command) => !unreachable(command, context));
	if (reachable.length === step.commands.length) return step;
	const missed = brnCalendarFocusMissed<D, Cause>(step.state, context, true);
	return { state: missed.state, commands: [...reachable, ...missed.commands], result: step.result };
}
