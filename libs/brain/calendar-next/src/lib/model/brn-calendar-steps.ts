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
		case 'moving': {
			return brnCalendarDaysStep(state, event, context);
		}
		case 'resting-asking':
		case 'active-asking': {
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
	const shown = brnCalendarPlace(state, context);
	const held = brnCalendarAnnouncedPlace(state, context, shown);
	const asked = brnCalendarAnnouncedPlace(step.state, context, shown);
	const monthAsked = !brnCalendarSameDay(context.dates, held.month, asked.month);
	const announced: BrnCalendarCommand<D, Cause>[] = [];
	if (!brnCalendarSameDay(context.dates, held.focused, asked.focused)) {
		announced.push({ type: 'emit-focused-change', date: asked.focused });
	}
	if (monthAsked) announced.push({ type: 'emit-month-change', month: asked.month });
	return {
		state: monthAsked ? brnCalendarAsking(step.state, context, shown) : brnCalendarAdopted(step.state, context),
		commands: [...step.commands, ...announced],
		result: step.result,
	};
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
			return event.type === 'month-input' ? step : announcing(state, step, context);
		}
	}
}
