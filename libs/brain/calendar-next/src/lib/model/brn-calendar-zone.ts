import type { BrnCalendarDates } from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarState, BrnCalendarStep } from './brn-calendar-model';
import { brnCalendarWindow } from './brn-calendar-place';

function sameDay<D>(previous: BrnCalendarDates<D>, dates: BrnCalendarDates<D>, date: D): D {
	const values = { year: previous.getYear(date), month: previous.getMonth(date), day: previous.getDate(date) };
	return dates.startOfDay(dates.set(dates.startOfDay(date), values));
}

export function brnCalendarMonthInZone<D>(previous: BrnCalendarDates<D>, dates: BrnCalendarDates<D>, date: D): D {
	return dates.startOfMonth(sameDay(previous, dates, date));
}

function placed<D>(
	state: { readonly focused: D; readonly month: D },
	previous: BrnCalendarDates<D>,
	context: BrnCalendarContext<D>,
): { readonly focused: D; readonly month: D } {
	const focused = sameDay(previous, context.dates, state.focused);
	return {
		focused,
		month: brnCalendarWindow(context, brnCalendarMonthInZone(previous, context.dates, state.month), focused),
	};
}

function accepted<D, Cause>(
	before: { readonly focused: D },
	state: BrnCalendarState<D> & { readonly focused: D },
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const moved = context.dates.compare(before.focused, state.focused) !== 0;
	return {
		state,
		commands: moved ? [{ type: 'emit-focused-change', date: state.focused }] : [],
		result: 'accepted',
	};
}

export function brnCalendarZoneChanged<D, Cause>(
	state: BrnCalendarState<D>,
	previous: BrnCalendarDates<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (state.kind) {
		case 'pristine': {
			return { state, commands: [], result: 'ignored' };
		}
		case 'resting':
		case 'active':
		case 'arriving': {
			return accepted(state, { ...state, ...placed(state, previous, context) }, context);
		}
		case 'beyond': {
			return accepted(
				state,
				{ ...state, ...placed(state, previous, context), on: sameDay(previous, dates, state.on) },
				context,
			);
		}
		case 'moving': {
			return accepted(
				state,
				{ ...state, ...placed(state, previous, context), from: sameDay(previous, dates, state.from) },
				context,
			);
		}
		case 'resting-asking':
		case 'active-asking':
		case 'arriving-asking': {
			return accepted(
				state,
				{ ...state, ...placed(state, previous, context), asked: sameDay(previous, dates, state.asked) },
				context,
			);
		}
		case 'beyond-asking': {
			return accepted(
				state,
				{
					...state,
					...placed(state, previous, context),
					asked: sameDay(previous, dates, state.asked),
					on: sameDay(previous, dates, state.on),
				},
				context,
			);
		}
		case 'moving-asking': {
			return accepted(
				state,
				{
					...state,
					...placed(state, previous, context),
					asked: sameDay(previous, dates, state.asked),
					from: sameDay(previous, dates, state.from),
				},
				context,
			);
		}
		case 'months':
		case 'years': {
			return accepted(
				state,
				{
					...state,
					...placed(state, previous, context),
					cursor: brnCalendarMonthInZone(previous, dates, state.cursor),
				},
				context,
			);
		}
		case 'months-moving':
		case 'years-moving': {
			return accepted(
				state,
				{
					...state,
					...placed(state, previous, context),
					cursor: brnCalendarMonthInZone(previous, dates, state.cursor),
					from: brnCalendarMonthInZone(previous, dates, state.from),
				},
				context,
			);
		}
	}
}
