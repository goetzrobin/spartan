import { brnCalendarSameDay, brnCalendarSameMonth } from './brn-calendar-dates';
import type {
	BrnCalendarAskingState,
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarMoveTold,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarPlace, brnCalendarWindow } from './brn-calendar-place';
import { brnCalendarMonthReplaced } from './brn-calendar-replaced';
import { brnCalendarMonthInZone } from './brn-calendar-zone';

export const BRN_CALENDAR_NOT_MOVED: BrnCalendarMoveTold<never> = { focused: null, month: null };

function carried<D, Cause>(command: BrnCalendarCommand<D, Cause>): BrnCalendarMoveTold<D> {
	switch (command.type) {
		case 'emit-focused-change': {
			return { focused: command.date, month: null };
		}
		case 'emit-month-change': {
			return { focused: null, month: command.month };
		}
		case 'focus-day':
		case 'focus-cell':
		case 'propose-change':
		case 'report-kept':
		case 'prevent-default':
		case 'emit-nav-click': {
			return BRN_CALENDAR_NOT_MOVED;
		}
	}
}

function tells<D, Cause>(command: BrnCalendarCommand<D, Cause>): boolean {
	const { focused, month } = carried(command);
	return focused !== null || month !== null;
}

export function brnCalendarProposedLast<D, Cause>(step: BrnCalendarStep<D, Cause>): BrnCalendarStep<D, Cause> {
	const proposal = step.commands.find((command) => command.type === 'propose-change');
	if (proposal === undefined) return step;
	const others = step.commands.filter((command) => command !== proposal);
	const moved = others
		.map(carried)
		.reduce(
			(told, next) => ({ focused: next.focused ?? told.focused, month: next.month ?? told.month }),
			proposal.moved,
		);
	return { ...step, commands: [...others.filter((command) => !tells(command)), { ...proposal, moved }] };
}

type HeldState<D> = Exclude<BrnCalendarState<D>, BrnCalendarAskingState<D> | { readonly kind: 'pristine' }>;

function telling<D, Cause>(focused: D | null, month: D | null): readonly BrnCalendarCommand<D, Cause>[] {
	return [
		...(focused === null ? [] : [{ type: 'emit-focused-change', date: focused } as const]),
		...(month === null ? [] : [{ type: 'emit-month-change', month } as const]),
	];
}

function sameInstant<D>({ dates }: BrnCalendarContext<D>, told: D | null, held: D): boolean {
	return told !== null && dates.getTime(told) === dates.getTime(held);
}

function sameMonth<D>({ dates }: BrnCalendarContext<D>, told: D | null, held: D): boolean {
	return told !== null && brnCalendarSameMonth(dates, told, held);
}

function askingTold<D, Cause>(
	state: BrnCalendarAskingState<D>,
	context: BrnCalendarContext<D>,
	moved: BrnCalendarMoveTold<D>,
): readonly BrnCalendarCommand<D, Cause>[] {
	const asked = brnCalendarWindow(context, state.month, state.asked);
	return telling(
		sameInstant(context, moved.focused, state.focused) ? state.focused : null,
		sameMonth(context, moved.month, asked) ? asked : null,
	);
}

function heldTold<D, Cause>(
	state: HeldState<D>,
	context: BrnCalendarContext<D>,
	moved: BrnCalendarMoveTold<D>,
): readonly BrnCalendarCommand<D, Cause>[] {
	const { focused, month } = brnCalendarPlace(state, context);
	const onDay = sameInstant(context, moved.focused, state.focused);
	const inMonth = sameMonth(context, moved.month, state.month);
	const shifted = context.month === null && !brnCalendarSameDay(context.dates, state.month, month);
	return telling(
		onDay || !brnCalendarSameDay(context.dates, state.focused, focused) ? focused : null,
		inMonth || shifted ? month : null,
	);
}

function placed<D, Cause>(state: HeldState<D>, context: BrnCalendarContext<D>): BrnCalendarStep<D, Cause> {
	const { focused, month } = brnCalendarPlace(state, context);
	if (
		brnCalendarSameDay(context.dates, state.focused, focused) &&
		brnCalendarSameDay(context.dates, state.month, month)
	) {
		return { state, commands: [], result: 'ignored' };
	}
	switch (state.kind) {
		case 'resting':
		case 'active':
		case 'arriving':
		case 'beyond':
		case 'moving': {
			return brnCalendarMonthReplaced(state, context, state.focused);
		}
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return { state: { ...state, focused, month }, commands: [], result: 'accepted' };
		}
	}
}

function answered<D, Cause>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	moved: BrnCalendarMoveTold<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine': {
			return { state, commands: [], result: 'ignored' };
		}
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
		case 'beyond-asking':
		case 'moving-asking': {
			const commands = askingTold<D, Cause>(state, context, moved);
			return { state, commands, result: commands.length === 0 ? 'ignored' : 'accepted' };
		}
		case 'resting':
		case 'active':
		case 'arriving':
		case 'beyond':
		case 'moving':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			const step = placed<D, Cause>(state, context);
			const commands = [...step.commands, ...heldTold<D, Cause>(state, context, moved)];
			return { state: step.state, commands, result: commands.length === 0 ? step.result : 'accepted' };
		}
	}
}

export function brnCalendarChangeSettled<D, Cause>(
	state: BrnCalendarState<D>,
	{ outcome, moved, previous }: Extract<BrnCalendarEvent<D, Cause>, { type: 'change-settled' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (outcome) {
		case 'destroyed': {
			return { state, commands: [], result: 'ignored' };
		}
		case 'emitted':
		case 'repeated':
		case 'equal':
		case 'refused':
		case 'failed': {
			const month = moved.month === null ? null : brnCalendarMonthInZone(previous, context.dates, moved.month);
			return answered(state, context, { focused: moved.focused, month });
		}
	}
}
