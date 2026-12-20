import { brnCalendarMonthStart, brnCalendarSameDay } from './brn-calendar-dates';
import type { BrnCalendarCommand, BrnCalendarContext, BrnCalendarState } from './brn-calendar-model';
import { brnCalendarHolds, type BrnCalendarPlace } from './brn-calendar-place';

export function brnCalendarFocusing<D, Cause>(context: BrnCalendarContext<D>, date: D): BrnCalendarCommand<D, Cause> {
	return { type: 'focus-day', date, month: brnCalendarMonthStart(context.dates, date) };
}

export function brnCalendarReaching<D, Cause>(
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	focused: D,
	month: D,
	kept: readonly BrnCalendarCommand<D, Cause>[],
): readonly BrnCalendarCommand<D, Cause>[] {
	return brnCalendarHolds(context, place, month) ? kept : [brnCalendarFocusing(context, focused)];
}

export function brnCalendarTravelling<D>(
	context: BrnCalendarContext<D>,
	focused: D,
	month: D,
	from: D,
): BrnCalendarState<D> {
	return brnCalendarSameDay(context.dates, focused, from)
		? { kind: 'active', focused, month }
		: { kind: 'moving', focused, month, from: context.dates.startOfDay(from) };
}
