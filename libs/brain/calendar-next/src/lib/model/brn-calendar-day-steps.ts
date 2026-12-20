import { brnCalendarResolve } from './brn-calendar-availability';
import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarFocusing, brnCalendarReaching, brnCalendarTravelling } from './brn-calendar-focusing';
import { brnCalendarKeyMove } from './brn-calendar-keys';
import type {
	BrnCalendarChangeReason,
	BrnCalendarCommand,
	BrnCalendarContext,
	BrnCalendarDaysState,
	BrnCalendarEvent,
	BrnCalendarStep,
} from './brn-calendar-model';
import { brnCalendarMonthPicked, brnCalendarMonthStepped } from './brn-calendar-month-steps';
import { brnCalendarPlace, brnCalendarReach, brnCalendarWindow } from './brn-calendar-place';
import { brnCalendarPickedDate, brnCalendarSelect } from './brn-calendar-selection';
import { brnCalendarIgnored, brnCalendarViewOpened } from './brn-calendar-view-steps';
import { brnCalendarDayDisabled } from './brn-calendar-views';

function dayFocused<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
	focused: D,
): BrnCalendarStep<D, Cause> {
	const place = brnCalendarPlace(state, context);
	if (!brnCalendarSameDay(context.dates, brnCalendarReach(context, place, focused), focused)) {
		return brnCalendarIgnored(state);
	}
	const arrived: BrnCalendarStep<D, Cause> = {
		state: { kind: 'active', focused, month: brnCalendarWindow(context, place.month, focused) },
		commands: [],
		result: 'accepted',
	};
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'arriving': {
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

function blurred<D, Cause>(state: BrnCalendarDaysState<D>): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine':
		case 'resting': {
			return brnCalendarIgnored(state);
		}
		case 'active':
		case 'arriving':
		case 'moving': {
			return {
				state: { kind: 'resting', focused: state.focused, month: state.month },
				commands: [],
				result: 'accepted',
			};
		}
	}
}

function monthReplaced<D, Cause>(
	state: BrnCalendarDaysState<D>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	switch (state.kind) {
		case 'pristine': {
			return brnCalendarIgnored(state);
		}
		case 'resting': {
			const { focused, month } = brnCalendarPlace(state, context);
			return { state: { kind: 'resting', focused, month }, commands: [], result: 'accepted' };
		}
		case 'arriving': {
			const { focused, month } = brnCalendarPlace(state, context);
			return {
				state: { kind: 'arriving', focused, month },
				commands: [brnCalendarFocusing(context, focused)],
				result: 'accepted',
			};
		}
		case 'active':
		case 'moving': {
			const { focused, month } = brnCalendarPlace(state, context);
			return {
				state: { kind: 'active', focused, month },
				commands: [brnCalendarFocusing(context, focused)],
				result: 'accepted',
			};
		}
	}
}

function selecting<D, Cause>(
	context: BrnCalendarContext<D>,
	date: D,
	reason: BrnCalendarChangeReason,
	cause: Cause,
): readonly BrnCalendarCommand<D, Cause>[] {
	if (context.readOnly) return [];
	const picked = brnCalendarPickedDate(context.dates, context.selection, context.preserveTime, date);
	const selection = brnCalendarSelect(context, context.selection, picked);
	return selection === null ? [] : [{ type: 'propose-change', selection, reason, cause }];
}

function keyOrigin<D>(state: BrnCalendarDaysState<D>, context: BrnCalendarContext<D>, date: D): D {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'active':
		case 'arriving': {
			return date;
		}
		case 'moving': {
			return brnCalendarSameDay(context.dates, date, state.from) ? state.focused : date;
		}
	}
}

function keyPressed<D, Cause>(
	state: BrnCalendarDaysState<D>,
	event: Extract<BrnCalendarEvent<D, Cause>, { type: 'key-pressed' }>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	if (context.disabled) return brnCalendarIgnored(state);
	const { dates } = context;
	const place = brnCalendarPlace(state, context);
	const origin = keyOrigin(state, context, event.date);
	if (event.modifiers.length === 0 && (event.key === 'Enter' || event.key === ' ')) {
		if (brnCalendarDayDisabled(context, origin)) return brnCalendarIgnored(state);
		const focused = brnCalendarReach(context, place, origin);
		const month = brnCalendarWindow(context, place.month, focused);
		return {
			state: brnCalendarTravelling(context, focused, month, event.date),
			commands: [
				{ type: 'prevent-default', cause: event.cause },
				...selecting(context, origin, 'keyboard', event.cause),
				...(brnCalendarSameDay(dates, focused, origin)
					? []
					: brnCalendarReaching<D, Cause>(context, place, focused, month, [])),
			],
			result: 'accepted',
		};
	}
	const move = brnCalendarKeyMove(context, event.key, event.modifiers, origin, event.direction);
	if (move === null) return brnCalendarIgnored(state);
	const focused = brnCalendarReach(
		context,
		place,
		brnCalendarResolve(move.limits, move.target, move.step) ?? dates.startOfDay(origin),
	);
	const month = brnCalendarWindow(context, place.month, focused);
	return {
		state: brnCalendarTravelling(context, focused, month, event.date),
		commands: [
			{ type: 'prevent-default', cause: event.cause },
			...brnCalendarReaching<D, Cause>(context, place, focused, month, []),
		],
		result: 'accepted',
	};
}

export function brnCalendarDaysStep<D, Cause>(
	state: BrnCalendarDaysState<D>,
	event: BrnCalendarEvent<D, Cause>,
	context: BrnCalendarContext<D>,
): BrnCalendarStep<D, Cause> {
	const { dates } = context;
	switch (event.type) {
		case 'day-focused': {
			return dayFocused(state, context, dates.startOfDay(event.date));
		}
		case 'days-blurred': {
			return blurred(state);
		}
		case 'month-input': {
			return monthReplaced(state, context);
		}
		case 'key-pressed': {
			return keyPressed(state, event, context);
		}
		case 'day-pressed': {
			if (brnCalendarDayDisabled(context, event.date)) return brnCalendarIgnored(state);
			const place = brnCalendarPlace(state, context);
			const focused = brnCalendarReach(context, place, event.date);
			const month = brnCalendarWindow(context, place.month, focused);
			return {
				state: { kind: 'active', focused, month },
				commands: [
					...selecting(context, event.date, 'day-press', event.cause),
					...brnCalendarReaching<D, Cause>(context, place, focused, month, [
						brnCalendarFocusing(context, place.focused),
					]),
				],
				result: 'accepted',
			};
		}
		case 'previous-month-pressed': {
			return brnCalendarMonthStepped(state, context, -1);
		}
		case 'next-month-pressed': {
			return brnCalendarMonthStepped(state, context, 1);
		}
		case 'month-picked': {
			return brnCalendarMonthPicked(state, context, event.position, (shown) =>
				dates.set(shown, { month: event.month }),
			);
		}
		case 'year-picked': {
			return brnCalendarMonthPicked(state, context, event.position, (shown) => dates.set(shown, { year: event.year }));
		}
		case 'view-opened': {
			return brnCalendarViewOpened(state, context, event.view);
		}
		case 'view-closed':
		case 'month-cell-pressed':
		case 'year-cell-pressed':
		case 'cell-focused':
		case 'cell-key-pressed': {
			return brnCalendarIgnored(state);
		}
	}
}
