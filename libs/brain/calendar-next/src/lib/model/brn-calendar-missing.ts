import { brnCalendarUnavailable } from './brn-calendar-availability';
import { brnCalendarSameDay } from './brn-calendar-dates';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarFocusKnown,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarShows } from './brn-calendar-place';

type FromState<D> = Extract<BrnCalendarState<D>, { kind: 'moving' | 'moving-asking' }>;
type MissedState<D> = Extract<BrnCalendarState<D>, { kind: 'arriving' | 'arriving-asking' }> | FromState<D>;

function disabled<D>(context: BrnCalendarContext<D>, date: D): boolean {
	return context.disabled || brnCalendarUnavailable(context, date);
}

function believed<D>(state: MissedState<D>): D | null {
	switch (state.kind) {
		case 'arriving':
		case 'arriving-asking': {
			return null;
		}
		case 'moving':
		case 'moving-asking': {
			return state.from;
		}
	}
}

function known<D>(state: MissedState<D>, focus: BrnCalendarFocusKnown<D>): D | null {
	switch (focus.kind) {
		case 'elsewhere':
		case 'on-outside-day': {
			return null;
		}
		case 'on-day': {
			return focus.date;
		}
		case 'not-attempted': {
			return believed(state);
		}
	}
}

function heldDay<D>(state: MissedState<D>, context: BrnCalendarContext<D>, focus: BrnCalendarFocusKnown<D>): D | null {
	const day = known(state, focus);
	return day !== null && brnCalendarShows(context, state.month, day) && !disabled(context, day) ? day : null;
}

function settled<D, Cause>(
	state: MissedState<D>,
	context: BrnCalendarContext<D>,
	focus: BrnCalendarFocusKnown<D>,
): BrnCalendarStep<D, Cause> {
	const { month } = state;
	const day = heldDay(state, context, focus);
	const focused = day === null ? state.focused : context.dates.startOfDay(day);
	const commands: BrnCalendarCommand<D, Cause>[] =
		day === null || brnCalendarSameDay(context.dates, state.focused, day)
			? []
			: [{ type: 'emit-focused-change', date: focused }];
	switch (state.kind) {
		case 'arriving':
		case 'moving': {
			return { state: { kind: day === null ? 'resting' : 'active', focused, month }, commands, result: 'accepted' };
		}
		case 'arriving-asking':
		case 'moving-asking': {
			return {
				state: { kind: day === null ? 'resting-asking' : 'active-asking', focused, month, asked: state.asked },
				commands,
				result: 'accepted',
			};
		}
	}
}

function outsideDay<D>(context: BrnCalendarContext<D>, focus: BrnCalendarFocusKnown<D>): D | null {
	switch (focus.kind) {
		case 'elsewhere':
		case 'on-day':
		case 'not-attempted': {
			return null;
		}
		case 'on-outside-day': {
			return disabled(context, focus.date) ? null : context.dates.startOfDay(focus.date);
		}
	}
}

function heldBeyond<D, Cause>(state: MissedState<D>, on: D): BrnCalendarStep<D, Cause> {
	const { focused, month } = state;
	switch (state.kind) {
		case 'arriving':
		case 'moving': {
			return { state: { kind: 'beyond', focused, month, on }, commands: [], result: 'accepted' };
		}
		case 'arriving-asking':
		case 'moving-asking': {
			return {
				state: { kind: 'beyond-asking', focused, month, asked: state.asked, on },
				commands: [],
				result: 'accepted',
			};
		}
	}
}

export function brnCalendarFocusMissed<D, Cause>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	focus: BrnCalendarFocusKnown<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'beyond':
		case 'resting-asking':
		case 'active-asking':
		case 'beyond-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return { state, commands: [], result: 'ignored' };
		}
		case 'arriving':
		case 'arriving-asking':
		case 'moving':
		case 'moving-asking': {
			const on = outsideDay(context, focus);
			return on === null ? settled(state, context, focus) : heldBeyond(state, on);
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
		case 'report-kept':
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
	const missed = brnCalendarFocusMissed<D, Cause>(step.state, context, { kind: 'not-attempted' });
	return { state: missed.state, commands: [...reachable, ...missed.commands], result: step.result };
}
