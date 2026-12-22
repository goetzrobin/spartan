import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarMoved } from './brn-calendar-focusing';
import { brnCalendarFocusMissed } from './brn-calendar-missing';
import type {
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarFocusSeen,
	BrnCalendarStep,
} from './brn-calendar-model';
import {
	brnCalendarFocusBeyond,
	type BrnCalendarPlace,
	brnCalendarPlace,
	brnCalendarReach,
} from './brn-calendar-place';
import { brnCalendarIgnored } from './brn-calendar-view-steps';

export function brnCalendarDaysBlurred<D, Cause>(state: BrnCalendarDaysState<D>): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return brnCalendarIgnored(state);
		}
		case 'active':
		case 'arriving':
		case 'beyond':
		case 'moving': {
			return {
				state: { kind: 'resting', focused: state.focused, month: state.month },
				commands: [],
				result: 'accepted',
			};
		}
	}
}

function focusedBeyond<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	on: D,
): BrnCalendarStep<D, Cause> {
	const beyond: BrnCalendarStep<D, Cause> = {
		state: { kind: 'beyond', focused: place.focused, month: place.month, on },
		commands: [],
		result: 'accepted',
	};
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving': {
			return beyond;
		}
		case 'beyond': {
			return brnCalendarSameDay(context.dates, state.on, on) ? brnCalendarIgnored(state) : beyond;
		}
		case 'moving': {
			return brnCalendarIgnored(state);
		}
	}
}

export function brnCalendarDayFocused<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	focused: D,
): BrnCalendarStep<D, Cause> {
	const place = brnCalendarPlace(state, context);
	if (brnCalendarFocusBeyond(context, place, focused)) {
		return focusedBeyond(state, context, place, focused);
	}
	if (!brnCalendarSameDay(context.dates, brnCalendarReach(context, place, focused), focused)) {
		return brnCalendarIgnored(state);
	}
	const arrived = brnCalendarMoved<D, Cause>(context, place, focused, place.month, { kind: 'on', date: focused });
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'arriving':
		case 'beyond': {
			return arrived;
		}
		case 'active': {
			return brnCalendarSameDay(context.dates, state.focused, focused) ? brnCalendarIgnored(state) : arrived;
		}
		case 'moving': {
			return brnCalendarSameDay(context.dates, state.focused, focused) ? arrived : brnCalendarIgnored(state);
		}
	}
}

export function brnCalendarDayFocusMissed<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	date: D,
	focus: BrnCalendarFocusSeen<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'beyond': {
			return brnCalendarIgnored(state);
		}
		case 'arriving':
		case 'moving': {
			return brnCalendarSameDay(context.dates, state.focused, date)
				? brnCalendarFocusMissed(state, context, focus)
				: brnCalendarIgnored(state);
		}
	}
}
