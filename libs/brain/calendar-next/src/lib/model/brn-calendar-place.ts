import {
	brnCalendarNearestEnabledInMonth,
	brnCalendarSettle,
	brnCalendarUnavailable,
} from './brn-calendar-availability';
import {
	brnCalendarCompareMonths,
	brnCalendarDayInMonth,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarShiftMonthStart,
} from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarState, BrnCalendarStep } from './brn-calendar-model';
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

export function brnCalendarNearestMonth<D>(context: BrnCalendarContext<D>, month: D): D {
	const { dates, min, max } = context;
	if (min !== null && brnCalendarCompareMonths(dates, month, min) < 0) return brnCalendarMonthStart(dates, min);
	if (max !== null && brnCalendarCompareMonths(dates, month, max) > 0) return brnCalendarMonthStart(dates, max);
	return brnCalendarMonthStart(dates, month);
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

export function brnCalendarRequestedPlace<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarPlace<D> {
	switch (state.kind) {
		case 'pristine': {
			const start = brnCalendarSelectionAnchor(context.selection) ?? context.defaultFocused ?? context.today;
			const focused = brnCalendarSettle(context, start);
			return { focused, month: brnCalendarMonthStart(context.dates, focused) };
		}
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'arriving':
		case 'arriving-asking':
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

export function brnCalendarAnnouncedPlace<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	before: BrnCalendarPlace<D>,
): BrnCalendarPlace<D> {
	switch (state.kind) {
		case 'pristine': {
			return before;
		}
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'moving-asking':
		case 'moving':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return brnCalendarRequestedPlace(state, context);
		}
	}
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

function focusTravelling<D>(context: BrnCalendarContext<D>, origin: BrnCalendarPlace<D>, from: D): boolean {
	return !brnCalendarSameDay(context.dates, from, origin.focused) && brnCalendarShows(context, origin.month, from);
}

export function brnCalendarHolds<D>(context: BrnCalendarContext<D>, origin: BrnCalendarPlace<D>, month: D): boolean {
	return context.month !== null && !brnCalendarSameDay(context.dates, origin.month, month);
}

export function brnCalendarAsking<D, Cause>(
	step: BrnCalendarStep<D, Cause>,
	context: BrnCalendarContext<D>,
	origin: BrnCalendarPlace<D>,
): BrnCalendarStep<D, Cause> {
	const { state, commands, result } = step;
	if (context.month === null) return step;
	const request = { focused: origin.focused, month: origin.month };
	switch (state.kind) {
		case 'resting': {
			return { state: { kind: 'resting-asking', ...request, asked: state.focused }, commands, result };
		}
		case 'active': {
			return { state: { kind: 'active-asking', ...request, asked: state.focused }, commands, result };
		}
		case 'arriving': {
			return { state: { kind: 'arriving-asking', ...request, asked: state.focused }, commands, result };
		}
		case 'moving': {
			return focusTravelling(context, origin, state.from)
				? { state: { kind: 'moving-asking', ...request, asked: state.focused, from: state.from }, commands, result }
				: { state: { kind: 'active-asking', ...request, asked: state.focused }, commands, result };
		}
		case 'pristine':
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking':
		case 'moving-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return { state: brnCalendarAdopted(state, context), commands, result };
		}
	}
}
