import { brnCalendarSettle } from './brn-calendar-availability';
import type { BrnCalendarContext, BrnCalendarState, BrnCalendarStep } from './brn-calendar-model';
import { brnCalendarWindow } from './brn-calendar-place';

export function brnCalendarZoneChanged<D, Cause>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine': {
			return { state, commands: [], result: 'ignored' };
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
			const focused = brnCalendarSettle(context, state.focused);
			const month = brnCalendarWindow(context, state.month, focused);
			return { state: { ...state, focused, month }, commands: [], result: 'accepted' };
		}
	}
}
