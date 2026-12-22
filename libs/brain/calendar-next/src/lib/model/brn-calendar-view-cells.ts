import { brnMonthsInYear } from '@spartan-ng/brain/core/pure';
import { brnCalendarSupports } from './brn-calendar-availability';
import { brnCalendarInYear, brnCalendarMonthStart, brnCalendarSameMonth } from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarState, BrnCalendarView } from './brn-calendar-model';
import { type BrnCalendarPlace } from './brn-calendar-place';
import { brnCalendarMonthOutOfRange, brnCalendarYearOutOfRange } from './brn-calendar-views';

export const BRN_CALENDAR_YEARS_PER_PAGE = 12;
export const BRN_CALENDAR_VIEW_COLUMNS = 4;

export interface BrnCalendarYearPage {
	readonly start: number;
	readonly end: number;
}

export interface BrnCalendarViewCell<D> {
	readonly date: D;
	readonly value: number;
	readonly selected: boolean;
	readonly today: boolean;
	readonly disabled: boolean;
	readonly tabStop: boolean;
}

type Entry<D> = Omit<BrnCalendarViewCell<D>, 'tabStop'>;

export function brnCalendarViewOf<D>(state: BrnCalendarState<D>): BrnCalendarView {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'moving-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving': {
			return 'days';
		}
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

export function brnCalendarYearPage<D>(context: BrnCalendarContext<D>, date: D): BrnCalendarYearPage {
	const year = context.dates.getYear(date);
	const offset = ((year % BRN_CALENDAR_YEARS_PER_PAGE) + BRN_CALENDAR_YEARS_PER_PAGE) % BRN_CALENDAR_YEARS_PER_PAGE;
	return { start: year - offset, end: year - offset + BRN_CALENDAR_YEARS_PER_PAGE - 1 };
}

function withTabStop<D>(entries: readonly Entry<D>[], cursor: number): readonly BrnCalendarViewCell<D>[] {
	const stop = entries[cursor]?.disabled === false ? cursor : entries.findIndex((entry) => !entry.disabled);
	return entries.map((entry, index) => ({ ...entry, tabStop: index === stop }));
}

export function brnCalendarMonthCells<D>(
	context: BrnCalendarContext<D>,
	focused: D,
	cursor: D,
): readonly BrnCalendarViewCell<D>[] {
	const { dates } = context;
	const first = brnCalendarMonthStart(dates, cursor);
	const shown = brnCalendarSupports(context, context.today);
	const entries = Array.from({ length: brnMonthsInYear(dates, first) }, (_, value): Entry<D> => {
		const date = brnCalendarMonthStart(dates, dates.set(first, { month: value }));
		const exists = dates.getMonth(date) === value;
		return {
			date,
			value,
			selected: exists && brnCalendarSameMonth(dates, date, focused),
			today: exists && shown && brnCalendarSameMonth(dates, date, context.today),
			disabled: !exists || brnCalendarMonthOutOfRange(context, date),
		};
	});
	return withTabStop(entries, dates.getMonth(first));
}

export function brnCalendarYearCells<D>(
	context: BrnCalendarContext<D>,
	focused: D,
	cursor: D,
): readonly BrnCalendarViewCell<D>[] {
	const { dates } = context;
	const first = brnCalendarMonthStart(dates, cursor);
	const shown = brnCalendarSupports(context, context.today);
	const page = brnCalendarYearPage(context, first);
	const entries = Array.from({ length: BRN_CALENDAR_YEARS_PER_PAGE }, (_, index): Entry<D> => {
		const value = page.start + index;
		const date = brnCalendarInYear(dates, first, value);
		return {
			date,
			value,
			selected: value === dates.getYear(focused),
			today: shown && value === dates.getYear(context.today),
			disabled: dates.getYear(date) !== value || brnCalendarYearOutOfRange(context, date),
		};
	});
	return withTabStop(entries, dates.getYear(first) - page.start);
}

export function brnCalendarViewCells<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
): readonly BrnCalendarViewCell<D>[] {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'moving-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving': {
			return [];
		}
		case 'months':
		case 'months-moving': {
			return brnCalendarMonthCells(context, state.focused, state.cursor);
		}
		case 'years':
		case 'years-moving': {
			return brnCalendarYearCells(context, state.focused, state.cursor);
		}
	}
}

export function brnCalendarViewYears<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
): BrnCalendarYearPage {
	const { dates } = context;
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'resting-asking':
		case 'active':
		case 'active-asking':
		case 'moving-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'moving': {
			return { start: dates.getYear(place.month), end: dates.getYear(place.month) };
		}
		case 'months':
		case 'months-moving': {
			return { start: dates.getYear(state.cursor), end: dates.getYear(state.cursor) };
		}
		case 'years':
		case 'years-moving': {
			return brnCalendarYearPage(context, state.cursor);
		}
	}
}
