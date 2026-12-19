import { brnCalendarSameMonth } from './brn-calendar-dates';
import type {
	BrnCalendarContext,
	BrnCalendarMovingPickingState,
	BrnCalendarPickingState,
	BrnCalendarPickingView,
	BrnCalendarSettledPickingState,
} from './brn-calendar-model';
import { brnCalendarYearOutOfRange } from './brn-calendar-view-cells';
import { brnCalendarMonthOutOfRange } from './brn-calendar-views';

export function brnCalendarPickingView<D>(state: BrnCalendarPickingState<D>): BrnCalendarPickingView {
	switch (state.kind) {
		case 'months':
		case 'months-moving': {
			return 'months';
		}
		case 'years':
		case 'years-moving': {
			return 'years';
		}
	}
}

export function brnCalendarPickingAt<D>(
	state: BrnCalendarPickingState<D>,
	cursor: D,
): BrnCalendarSettledPickingState<D> {
	return { kind: brnCalendarPickingView(state), focused: state.focused, month: state.month, cursor };
}

export function brnCalendarPickingSettled<D>(state: BrnCalendarPickingState<D>): BrnCalendarSettledPickingState<D> {
	return brnCalendarPickingAt(state, state.cursor);
}

export function brnCalendarPickingMoving<D>(
	state: BrnCalendarPickingState<D>,
	cursor: D,
	from: D,
): BrnCalendarMovingPickingState<D> {
	const { focused, month } = state;
	switch (state.kind) {
		case 'months':
		case 'months-moving': {
			return { kind: 'months-moving', focused, month, cursor, from };
		}
		case 'years':
		case 'years-moving': {
			return { kind: 'years-moving', focused, month, cursor, from };
		}
	}
}

export function brnCalendarCellOutOfRange<D>(
	state: BrnCalendarSettledPickingState<D>,
	context: BrnCalendarContext<D>,
	date: D,
): boolean {
	switch (state.kind) {
		case 'months': {
			return brnCalendarMonthOutOfRange(context, date);
		}
		case 'years': {
			return brnCalendarYearOutOfRange(context, date);
		}
	}
}

export function brnCalendarSameCell<D>(
	state: BrnCalendarSettledPickingState<D>,
	context: BrnCalendarContext<D>,
	a: D,
	b: D,
): boolean {
	const { dates } = context;
	switch (state.kind) {
		case 'months': {
			return brnCalendarSameMonth(dates, a, b);
		}
		case 'years': {
			return dates.getYear(a) === dates.getYear(b);
		}
	}
}
