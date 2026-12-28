import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarFocusing } from './brn-calendar-focusing';
import type { BrnCalendarContext, BrnCalendarPlacedDaysState, BrnCalendarStep } from './brn-calendar-model';
import { brnCalendarPlace } from './brn-calendar-place';

export function brnCalendarMonthReplaced<D, Cause>(
	state: BrnCalendarPlacedDaysState<D>,
	context: BrnCalendarContext<D>,
	wanted: D,
): BrnCalendarStep<D, Cause> {
	const { focused, month } = brnCalendarPlace({ kind: 'resting', focused: wanted, month: state.month }, context);
	const kept = brnCalendarSameDay(context.dates, state.focused, focused);
	const focus = [brnCalendarFocusing<D, Cause>(context, focused)];
	switch (state.kind) {
		case 'resting': {
			return { state: { kind: 'resting', focused, month }, commands: [], result: 'accepted' };
		}
		case 'active': {
			return { state: { kind: kept ? 'active' : 'arriving', focused, month }, commands: focus, result: 'accepted' };
		}
		case 'arriving':
		case 'beyond': {
			return { state: { kind: 'arriving', focused, month }, commands: focus, result: 'accepted' };
		}
		case 'moving': {
			return {
				state: kept ? { kind: 'moving', focused, month, from: state.from } : { kind: 'arriving', focused, month },
				commands: focus,
				result: 'accepted',
			};
		}
	}
}
