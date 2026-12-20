import { brnCalendarNearestEnabledInMonth, type BrnCalendarSearchStep } from './brn-calendar-availability';
import { brnCalendarMonthStart, brnCalendarShiftMonthStart } from './brn-calendar-dates';
import { brnCalendarFocusing, brnCalendarReaching, brnCalendarTravelling } from './brn-calendar-focusing';
import type { BrnCalendarContext, BrnCalendarDaysState, BrnCalendarStep } from './brn-calendar-model';
import {
	brnCalendarNearestMonth,
	type BrnCalendarPlace,
	brnCalendarPlace,
	brnCalendarWindow,
} from './brn-calendar-place';
import { brnCalendarIgnored } from './brn-calendar-view-steps';
import { brnCalendarNavigationLocked, brnCalendarPageSize, brnCalendarStepTarget } from './brn-calendar-views';

function shown<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	focused: D,
	month: D,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return { state: { kind: 'resting', focused, month }, commands: [], result: 'accepted' };
		}
		case 'active': {
			return {
				state: { kind: 'active', focused, month },
				commands: brnCalendarReaching(context, place, focused, month, []),
				result: 'accepted',
			};
		}
		case 'arriving': {
			return {
				state: { kind: 'arriving', focused, month },
				commands: brnCalendarReaching(context, place, focused, month, [brnCalendarFocusing(context, place.focused)]),
				result: 'accepted',
			};
		}
		case 'moving': {
			return {
				state: brnCalendarTravelling(context, focused, month, state.from),
				commands: brnCalendarReaching(context, place, focused, month, []),
				result: 'accepted',
			};
		}
	}
}

export function brnCalendarMonthStepped<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	step: BrnCalendarSearchStep,
): BrnCalendarStep<D, Cause> {
	const place = brnCalendarPlace(state, context);
	const focused = brnCalendarStepTarget(context, place, step);
	if (focused === null) return brnCalendarIgnored(state);
	const month = brnCalendarNearestMonth(
		context,
		brnCalendarShiftMonthStart(context.dates, place.month, step * brnCalendarPageSize(context)),
	);
	const first = brnCalendarWindow(context, month, focused);
	const moved = shown<D, Cause>(state, context, place, focused, first);
	return {
		state: moved.state,
		commands: [...moved.commands, { type: 'emit-nav-click', step, month: first }],
		result: moved.result,
	};
}

export function brnCalendarMonthPicked<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	position: number,
	pick: (shown: D) => D,
): BrnCalendarStep<D, Cause> {
	if (brnCalendarNavigationLocked(context)) return brnCalendarIgnored(state);
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const picked = brnCalendarMonthStart(dates, pick(brnCalendarShiftMonthStart(dates, place.month, position)));
	const target = brnCalendarNearestMonth(context, picked);
	const focused = brnCalendarNearestEnabledInMonth(context, target, dates.getDate(place.focused));
	if (focused === null) return brnCalendarIgnored(state);
	const first = brnCalendarNearestMonth(context, brnCalendarShiftMonthStart(dates, picked, -position));
	return shown(state, context, place, focused, brnCalendarWindow(context, first, focused));
}
