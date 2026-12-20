import { brnCalendarAskingStep } from './brn-calendar-asking';
import { brnCalendarMonthStart, brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarDaysStep } from './brn-calendar-day-steps';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import {
	brnCalendarAdopted,
	brnCalendarAnnouncedPlace,
	brnCalendarAsking,
	brnCalendarPlace,
} from './brn-calendar-place';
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
		case 'moving': {
			return brnCalendarDaysStep(state, event, context);
		}
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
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

function refocused<D, Cause>(
	next: BrnCalendarState<D>,
	commands: readonly BrnCalendarCommand<D, Cause>[],
	context: BrnCalendarContext<D>,
): readonly BrnCalendarCommand<D, Cause>[] {
	switch (next.kind) {
		case 'active-asking':
		case 'arriving-asking': {
			const held = brnCalendarMonthStart(context.dates, next.focused);
			return commands.map((command) =>
				command.type === 'focus-day' ? { type: 'focus-day', date: next.focused, month: held } : command,
			);
		}
		case 'resting-asking':
		case 'moving-asking': {
			return commands.filter((command) => command.type !== 'focus-day');
		}
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving':
		case 'moving':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return commands;
		}
	}
}

function announcing<D, Cause>(
	state: BrnCalendarState<D>,
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	const shown = brnCalendarPlace(state, context);
	const held = brnCalendarAnnouncedPlace(state, context, shown);
	const wanted = brnCalendarAnnouncedPlace(step.state, context, shown);
	const monthAsked =
		!brnCalendarSameDay(dates, held.month, wanted.month) && !brnCalendarSameDay(dates, shown.month, wanted.month);
	const next = monthAsked ? brnCalendarAsking(step.state, context, shown) : brnCalendarAdopted(step.state, context);
	const landed = brnCalendarAnnouncedPlace(next, context, shown);
	const announced: BrnCalendarCommand<D, Cause>[] = [];
	if (!brnCalendarSameDay(dates, shown.focused, landed.focused)) {
		announced.push({ type: 'emit-focused-change', date: landed.focused });
	}
	if (monthAsked) announced.push({ type: 'emit-month-change', month: wanted.month });
	return { state: next, commands: [...refocused(next, step.commands, context), ...announced], result: step.result };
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
		case 'moving':
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
		case 'moving-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			const { focused } = brnCalendarPlace(step.state, context);
			return brnCalendarSameDay(context.dates, state.focused, focused)
				? step
				: {
						state: step.state,
						commands: [...step.commands, { type: 'emit-focused-change', date: focused }],
						result: step.result,
					};
		}
	}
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
			return announcing(state, step, context);
		}
	}
}

export function nextBrnCalendarState<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const step = stepped(state, event, context);
	switch (step.result) {
		case 'ignored': {
			return step;
		}
		case 'accepted': {
			return announced(state, event, step, context);
		}
	}
}
