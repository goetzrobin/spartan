import { brnCalendarAskingStep } from './brn-calendar-asking';
import { brnCalendarSameDay } from './brn-calendar-dates';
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

function announcing<D, Cause>(
	state: BrnCalendarState<D>,
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	const shown = brnCalendarPlace(state, context);
	const wanted = brnCalendarAnnouncedPlace(step.state, context, shown);
	const monthAsked = !brnCalendarSameDay(dates, shown.month, wanted.month);
	const next = monthAsked
		? brnCalendarAsking(step, context, shown)
		: { state: brnCalendarAdopted(step.state, context), commands: step.commands, result: step.result };
	const landed = brnCalendarAnnouncedPlace(next.state, context, shown);
	const announced: BrnCalendarCommand<D, Cause>[] = [];
	if (!brnCalendarSameDay(dates, shown.focused, landed.focused)) {
		announced.push({ type: 'emit-focused-change', date: landed.focused });
	}
	if (monthAsked) announced.push({ type: 'emit-month-change', month: wanted.month });
	return { state: next.state, commands: [...next.commands, ...announced], result: next.result };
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
	const step = stepped(brnCalendarAdopted(state, context), event, context);
	switch (step.result) {
		case 'ignored': {
			return { state, commands: step.commands, result: step.result };
		}
		case 'accepted': {
			return announced(state, event, step, context);
		}
	}
}
