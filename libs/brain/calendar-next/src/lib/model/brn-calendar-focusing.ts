import { brnCalendarSettle } from './brn-calendar-availability';
import { brnCalendarMonthStart, brnCalendarSameDay } from './brn-calendar-dates';
import type {
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarState,
	BrnCalendarStep,
} from './brn-calendar-model';
import { type BrnCalendarPlace, brnCalendarWindow } from './brn-calendar-place';

export type BrnCalendarFocusSource<D> =
	| { readonly kind: 'outside' }
	| { readonly kind: 'unknown' }
	| { readonly kind: 'on'; readonly date: D }
	| { readonly kind: 'beyond'; readonly date: D };

export function brnCalendarFocusing<D, Cause>(context: BrnCalendarContext<D>, date: D): BrnCalendarCommand<D, Cause> {
	return { type: 'focus-day', date, month: brnCalendarMonthStart(context.dates, date) };
}

export function brnCalendarFocusSource<D>(
	state: BrnCalendarDaysState<D>,
	place: BrnCalendarPlace<D>,
): BrnCalendarFocusSource<D> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return { kind: 'outside' };
		}
		case 'active': {
			return { kind: 'on', date: place.focused };
		}
		case 'arriving': {
			return { kind: 'unknown' };
		}
		case 'beyond': {
			return { kind: 'beyond', date: state.on };
		}
		case 'moving': {
			return { kind: 'on', date: state.from };
		}
	}
}

function landed<D>(
	context: BrnCalendarContext<D>,
	source: BrnCalendarFocusSource<D>,
	focused: D,
	month: D,
): BrnCalendarState<D> {
	switch (source.kind) {
		case 'outside': {
			return { kind: 'resting', focused, month };
		}
		case 'unknown': {
			return { kind: 'arriving', focused, month };
		}
		case 'on': {
			return brnCalendarSameDay(context.dates, source.date, focused)
				? { kind: 'active', focused, month }
				: { kind: 'moving', focused, month, from: context.dates.startOfDay(source.date) };
		}
		case 'beyond': {
			return brnCalendarSameDay(context.dates, source.date, focused)
				? { kind: 'arriving', focused, month }
				: { kind: 'moving', focused, month, from: context.dates.startOfDay(source.date) };
		}
	}
}

function asking<D>(
	context: BrnCalendarContext<D>,
	source: BrnCalendarFocusSource<D>,
	origin: BrnCalendarPlace<D>,
	asked: D,
): BrnCalendarState<D> {
	const { focused, month } = origin;
	switch (source.kind) {
		case 'outside': {
			return { kind: 'resting-asking', focused, month, asked };
		}
		case 'unknown': {
			return { kind: 'arriving-asking', focused, month, asked };
		}
		case 'on': {
			return brnCalendarSameDay(context.dates, source.date, focused)
				? { kind: 'active-asking', focused, month, asked }
				: { kind: 'moving-asking', focused, month, asked, from: context.dates.startOfDay(source.date) };
		}
		case 'beyond': {
			return { kind: 'moving-asking', focused, month, asked, from: context.dates.startOfDay(source.date) };
		}
	}
}

function focusNeeded<D>(context: BrnCalendarContext<D>, source: BrnCalendarFocusSource<D>, target: D): boolean {
	switch (source.kind) {
		case 'outside': {
			return false;
		}
		case 'unknown':
		case 'beyond': {
			return true;
		}
		case 'on': {
			return !brnCalendarSameDay(context.dates, source.date, target);
		}
	}
}

export function brnCalendarMoved<D, Cause>(
	context: BrnCalendarContext<D>,
	origin: BrnCalendarPlace<D>,
	focused: D,
	month: D,
	source: BrnCalendarFocusSource<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	const settled = brnCalendarSettle(context, focused);
	const wanted = brnCalendarWindow(context, month, settled);
	const held = context.month !== null && !brnCalendarSameDay(dates, origin.month, wanted);
	const target = held ? origin.focused : focused;
	const commands: BrnCalendarCommand<D, Cause>[] = [];
	if (focusNeeded(context, source, target)) commands.push(brnCalendarFocusing(context, target));
	if (!held && !brnCalendarSameDay(dates, origin.focused, settled)) {
		commands.push({ type: 'emit-focused-change', date: settled });
	}
	if (!brnCalendarSameDay(dates, origin.month, wanted)) commands.push({ type: 'emit-month-change', month: wanted });
	return {
		state: held ? asking(context, source, origin, focused) : landed(context, source, focused, month),
		commands,
		result: 'accepted',
	};
}
