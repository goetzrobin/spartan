import { brnCalendarNearestEnabledInMonth, type BrnCalendarSearchStep } from './brn-calendar-availability';
import { brnCalendarMonthStart, brnCalendarShiftMonthStart } from './brn-calendar-dates';
import { type BrnCalendarFocusSource, brnCalendarFocusSource, brnCalendarMoved } from './brn-calendar-focusing';
import type { BrnCalendarContext, BrnCalendarDaysState, BrnCalendarStep } from './brn-calendar-model';
import {
	brnCalendarNearestMonth,
	type BrnCalendarPlace,
	brnCalendarPlace,
	brnCalendarWindow,
} from './brn-calendar-place';
import { brnCalendarIgnored } from './brn-calendar-view-steps';
import { brnCalendarNavigationLocked, brnCalendarPageSize, brnCalendarStepTarget } from './brn-calendar-views';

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
	const moved = brnCalendarMoved<D, Cause>(context, place, focused, first, brnCalendarFocusSource(state, place));
	return {
		state: moved.state,
		commands: [...moved.commands, { type: 'emit-nav-click', step, month: first }],
		result: moved.result,
	};
}

function pickSource<D>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
): BrnCalendarFocusSource<D> {
	const source = brnCalendarFocusSource(state, place);
	switch (context.monthPickFocus) {
		case 'stay': {
			return source;
		}
		case 'day': {
			return source.kind === 'outside' ? { kind: 'unknown' } : source;
		}
	}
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
	return brnCalendarMoved(
		context,
		place,
		focused,
		brnCalendarWindow(context, first, focused),
		pickSource(state, context, place),
	);
}
