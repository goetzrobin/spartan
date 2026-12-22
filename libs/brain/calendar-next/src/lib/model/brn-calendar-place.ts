import {
	brnCalendarEarliest,
	brnCalendarFindEnabled,
	brnCalendarLatest,
	brnCalendarNearestEnabledInMonth,
	brnCalendarSettle,
	brnCalendarUnavailable,
	brnCalendarWithin,
} from './brn-calendar-availability';
import {
	brnCalendarCompareMonths,
	brnCalendarDayInMonth,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarSameMonth,
	brnCalendarShiftMonthStart,
} from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarState } from './brn-calendar-model';
import { brnCalendarSelectionAnchor } from './brn-calendar-selection';

export interface BrnCalendarPlace<D> {
	readonly focused: D;
	readonly month: D;
}

export function brnCalendarWindow<D>(context: BrnCalendarContext<D>, month: D, focused: D): D {
	const { dates } = context;
	const span = Math.max(context.numberOfMonths, 1) - 1;
	if (brnCalendarCompareMonths(dates, focused, month) < 0) return brnCalendarMonthStart(dates, focused);
	if (brnCalendarCompareMonths(dates, focused, brnCalendarShiftMonthStart(dates, month, span)) > 0) {
		return brnCalendarShiftMonthStart(dates, focused, -span);
	}
	return brnCalendarMonthStart(dates, month);
}

export function brnCalendarCappedMonth<D>(context: BrnCalendarContext<D>, month: D): D {
	const { dates, navEnd } = context;
	const start = brnCalendarMonthStart(dates, month);
	if (navEnd === null) return start;
	const last = brnCalendarShiftMonthStart(dates, navEnd, 1 - Math.max(context.numberOfMonths, 1));
	return brnCalendarCompareMonths(dates, start, last) > 0 ? last : start;
}

export function brnCalendarNearestMonth<D>(context: BrnCalendarContext<D>, month: D): D {
	const { dates } = context;
	const min = brnCalendarEarliest(context);
	const max = brnCalendarLatest(context);
	const capped = brnCalendarCappedMonth(
		context,
		max !== null && brnCalendarCompareMonths(dates, month, max) > 0 ? max : month,
	);
	return min !== null && brnCalendarCompareMonths(dates, capped, min) < 0 ? brnCalendarMonthStart(dates, min) : capped;
}

export function brnCalendarShows<D>(context: BrnCalendarContext<D>, month: D, date: D): boolean {
	const { dates } = context;
	const last = brnCalendarShiftMonthStart(dates, month, Math.max(context.numberOfMonths, 1) - 1);
	return brnCalendarCompareMonths(dates, date, month) >= 0 && brnCalendarCompareMonths(dates, date, last) <= 0;
}

function focusWithin<D>(context: BrnCalendarContext<D>, month: D, wanted: D): D {
	const { dates } = context;
	const kept = [wanted, brnCalendarSelectionAnchor(context.selection), context.today].find(
		(date) => date !== null && brnCalendarShows(context, month, date) && !brnCalendarUnavailable(context, date),
	);
	if (kept !== undefined && kept !== null) return dates.startOfDay(kept);
	const day = dates.getDate(wanted);
	return brnCalendarNearestEnabledInMonth(context, month, day) ?? brnCalendarDayInMonth(dates, month, day);
}

export function brnCalendarReach<D>(context: BrnCalendarContext<D>, place: BrnCalendarPlace<D>, wanted: D): D {
	const day = context.dates.startOfDay(wanted);
	return context.disableNavigation && !brnCalendarShows(context, place.month, day) ? place.focused : day;
}

export function brnCalendarFocusBeyond<D>(
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	date: D,
): boolean {
	return !context.disableNavigation && !brnCalendarShows(context, place.month, date);
}

function tabStopOf<D>(context: BrnCalendarContext<D>, start: D): D {
	const { dates } = context;
	const day = dates.startOfDay(start);
	if (!brnCalendarUnavailable(context, day)) return day;
	switch (context.tabStop) {
		case 'first-day': {
			const kept = [context.defaultFocused, context.today]
				.filter((candidate): candidate is D => candidate !== null && brnCalendarSameMonth(dates, candidate, day))
				.map((candidate) => dates.startOfDay(candidate))
				.find((candidate) => !brnCalendarUnavailable(context, candidate));
			if (kept !== undefined) return kept;
			const month = brnCalendarWithin(context, brnCalendarMonthStart(dates, day), brnCalendarMonthEnd(dates, day));
			return brnCalendarFindEnabled(month, brnCalendarMonthStart(dates, day), 1) ?? brnCalendarSettle(context, day);
		}
		case 'next-enabled-day': {
			return brnCalendarSettle(context, day);
		}
	}
}

export function brnCalendarRequestedPlace<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarPlace<D> {
	switch (state.kind) {
		case 'pristine': {
			const start = brnCalendarSelectionAnchor(context.selection) ?? context.defaultFocused ?? context.today;
			const focused = tabStopOf(context, start);
			return { focused, month: brnCalendarNearestMonth(context, focused) };
		}
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving-asking':
		case 'moving':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			const focused = brnCalendarSettle(context, state.focused);
			return { focused, month: brnCalendarWindow(context, state.month, focused) };
		}
	}
}

export function brnCalendarPlace<D>(state: BrnCalendarState<D>, context: BrnCalendarContext<D>): BrnCalendarPlace<D> {
	const requested = brnCalendarRequestedPlace(state, context);
	if (context.month === null) return requested;
	const month = brnCalendarNearestMonth(context, context.month);
	return { focused: focusWithin(context, month, requested.focused), month };
}

export function brnCalendarAdopted<D>(state: BrnCalendarState<D>, context: BrnCalendarContext<D>): BrnCalendarState<D> {
	if (context.month === null) return state;
	switch (state.kind) {
		case 'pristine': {
			return state;
		}
		case 'moving': {
			const { focused, month } = brnCalendarPlace(state, context);
			return brnCalendarSameDay(context.dates, focused, state.focused)
				? { ...state, focused, month }
				: { kind: 'active', focused, month };
		}
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			const { focused, month } = brnCalendarPlace(state, context);
			return { ...state, focused, month };
		}
	}
}
