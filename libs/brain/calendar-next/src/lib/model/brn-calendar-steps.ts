import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarDaysStep } from './brn-calendar-day-steps';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarAdopted, brnCalendarAnnouncedPlace, brnCalendarPlace } from './brn-calendar-place';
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
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return brnCalendarPickingStep(state, event, context);
		}
	}
}

export function nextBrnCalendarState<D, Cause>(
	state: BrnCalendarState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const current = brnCalendarAdopted(state, context);
	const step = stepped(current, event, context);
	const before = brnCalendarPlace(current, context);
	const after = brnCalendarAnnouncedPlace(step.state, context, before);
	const announced: BrnCalendarCommand<D, Cause>[] = [];
	if (!brnCalendarSameDay(context.dates, before.focused, after.focused)) {
		announced.push({ type: 'emit-focused-change', date: after.focused });
	}
	if (!brnCalendarSameDay(context.dates, before.month, after.month)) {
		announced.push({ type: 'emit-month-change', month: after.month });
	}
	return announced.length === 0 ? step : { ...step, commands: [...step.commands, ...announced] };
}
