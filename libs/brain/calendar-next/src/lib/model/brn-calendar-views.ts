import { brnMonthsInYear } from '@spartan-ng/brain/core/pure';
import {
	brnCalendarAfterMax,
	brnCalendarAfterNavEnd,
	brnCalendarBeforeMin,
	brnCalendarBeforeNavStart,
	brnCalendarDayKey,
	brnCalendarEarliest,
	brnCalendarLatest,
	brnCalendarNearestEnabledInMonth,
	brnCalendarNearestSupported,
	type BrnCalendarSearchStep,
	brnCalendarSupports,
	brnCalendarUnavailable,
} from './brn-calendar-availability';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	brnCalendarCompareMonths,
	type BrnCalendarDates,
	brnCalendarInYear,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarSameMonth,
	brnCalendarShiftDays,
	brnCalendarShiftMonthStart,
	brnCalendarWeekEnd,
	brnCalendarWeekStart,
} from './brn-calendar-dates';
import { brnCalendarDateMatches } from './brn-calendar-matchers';
import type { BrnCalendarContext, BrnCalendarState } from './brn-calendar-model';
import { brnCalendarNearestMonth, type BrnCalendarPlace } from './brn-calendar-place';
import { type BrnCalendarDaySelection, brnCalendarDaySelection } from './brn-calendar-selection';

export interface BrnCalendarDayMarks extends BrnCalendarDaySelection {
	readonly outside: boolean;
	readonly today: boolean;
	readonly disabled: boolean;
	readonly closed: boolean;
	readonly tabStop: boolean;
	readonly focused: boolean;
	readonly selectedSingle: boolean;
	readonly hidden: boolean;
	readonly modifiers: readonly string[];
}

const WEEKS_LIMIT = 8;
const SELECTED_MODIFIER = 'selected';
const FIXED_WEEKS = 6;

export function brnCalendarMonths<D>(context: BrnCalendarContext<D>, month: D): readonly D[] {
	const { dates, navEnd } = context;
	return Array.from({ length: Math.max(context.numberOfMonths, 1) }, (_, index) =>
		brnCalendarShiftMonthStart(dates, month, index),
	).filter((each, index, months) => {
		const before = months[index - 1];
		if (before === undefined) return true;
		return (
			!brnCalendarSameMonth(dates, before, each) &&
			(navEnd === null || brnCalendarCompareMonths(dates, each, navEnd) <= 0)
		);
	});
}

export function brnCalendarWeeks<D>(context: BrnCalendarContext<D>, month: D): readonly (readonly D[])[] {
	const { dates, weekStartsOn, navEnd, supported } = context;
	const monthFirst = brnCalendarWeekStart(dates, brnCalendarMonthStart(dates, month), weekStartsOn);
	const reach = supported === null ? monthFirst : brnCalendarWeekStart(dates, supported.first, weekStartsOn);
	const first = dates.compare(reach, monthFirst) > 0 ? reach : monthFirst;
	const monthLast = brnCalendarWeekEnd(dates, brnCalendarMonthEnd(dates, month), weekStartsOn);
	const navLast = navEnd === null ? monthLast : brnCalendarWeekEnd(dates, navEnd, weekStartsOn);
	const last = dates.compare(navLast, monthLast) < 0 ? navLast : monthLast;
	const weeks: D[][] = [];
	for (
		let start = first;
		weeks.length < WEEKS_LIMIT &&
		(dates.compare(start, last) <= 0 || (context.fixedWeeks && weeks.length < FIXED_WEEKS));
		start = brnCalendarShiftDays(dates, start, BRN_CALENDAR_DAYS_PER_WEEK)
	) {
		weeks.push(Array.from({ length: BRN_CALENDAR_DAYS_PER_WEEK }, (_, day) => brnCalendarShiftDays(dates, start, day)));
	}
	return weeks;
}

export function brnCalendarShownDay<D>(context: BrnCalendarContext<D>, month: D, key: string): D | null {
	const shown = brnCalendarMonths(context, month)
		.flatMap((each) => brnCalendarWeeks(context, each).flat())
		.find((date) => brnCalendarDayKey(context, date) === key);
	return shown ?? null;
}

export function brnCalendarWeekdays<D>(context: BrnCalendarContext<D>, month: D): readonly D[] {
	const start = brnCalendarWeekStart(context.dates, brnCalendarMonthStart(context.dates, month), context.weekStartsOn);
	return Array.from({ length: BRN_CALENDAR_DAYS_PER_WEEK }, (_, day) =>
		brnCalendarShiftDays(context.dates, start, day),
	);
}

export function brnCalendarDayDisabled<D>(context: BrnCalendarContext<D>, date: D): boolean {
	return context.disabled || brnCalendarUnavailable(context, date);
}

export function brnCalendarDayHidden<D>(context: BrnCalendarContext<D>, date: D, outside: boolean): boolean {
	return (
		brnCalendarDateMatches(context.dates, date, context.dateHidden) ||
		brnCalendarBeforeNavStart(context, date) ||
		brnCalendarAfterNavEnd(context, date) ||
		(outside && !context.showOutsideDays)
	);
}

function focusInDays<D>(state: BrnCalendarState<D>): boolean {
	switch (state.kind) {
		case 'pristine':
		case 'resting':
		case 'resting-asking':
		case 'arriving':
		case 'arriving-asking':
		case 'beyond':
		case 'beyond-asking':
		case 'months':
		case 'years':
		case 'months-moving':
		case 'years-moving': {
			return false;
		}
		case 'active':
		case 'active-asking':
		case 'moving-asking':
		case 'moving': {
			return true;
		}
	}
}

export function brnCalendarDayMarks<D>(
	state: BrnCalendarState<D>,
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	month: D,
	date: D,
): BrnCalendarDayMarks {
	const { dates } = context;
	const outside = !brnCalendarSameMonth(dates, date, month) || !brnCalendarSupports(context, date);
	const selection = brnCalendarDaySelection(dates, context.selection, date);
	const hidden = brnCalendarDayHidden(context, date, outside);
	const modifiers = Object.keys(context.modifiers).filter((name) =>
		brnCalendarDateMatches(dates, date, context.modifiers[name] ?? false),
	);
	const selected = selection.selected || modifiers.includes(SELECTED_MODIFIER);
	const tabStop = !outside && !hidden && brnCalendarSameDay(dates, date, place.focused);
	const closed = brnCalendarDayDisabled(context, date) || hidden;
	return {
		...selection,
		selected,
		outside,
		today: brnCalendarSameDay(dates, date, context.today),
		disabled: closed && !hidden,
		closed,
		tabStop,
		focused: tabStop && focusInDays(state),
		selectedSingle: selected && !selection.rangeStart && !selection.rangeEnd,
		hidden,
		modifiers,
	};
}

export function brnCalendarEdgeShown<D>(
	context: BrnCalendarContext<D>,
	month: D,
	step: BrnCalendarSearchStep,
): boolean {
	const { dates } = context;
	const min = brnCalendarEarliest(context);
	const max = brnCalendarLatest(context);
	if (step < 0) return min !== null && brnCalendarCompareMonths(dates, min, month) >= 0;
	const last = brnCalendarShiftMonthStart(dates, month, Math.max(context.numberOfMonths, 1) - 1);
	return max !== null && brnCalendarCompareMonths(dates, max, last) <= 0;
}

export function brnCalendarNavigationLocked<D>(context: BrnCalendarContext<D>): boolean {
	return context.disabled || context.disableNavigation;
}

export function brnCalendarPageSize<D>(context: BrnCalendarContext<D>): number {
	return context.pagedNavigation ? Math.max(context.numberOfMonths, 1) : 1;
}

export function brnCalendarStepTarget<D>(
	context: BrnCalendarContext<D>,
	place: BrnCalendarPlace<D>,
	step: BrnCalendarSearchStep,
): D | null {
	if (brnCalendarNavigationLocked(context) || brnCalendarEdgeShown(context, place.month, step)) return null;
	const month = brnCalendarNearestMonth(
		context,
		brnCalendarShiftMonthStart(context.dates, place.focused, step * brnCalendarPageSize(context)),
	);
	return brnCalendarNearestEnabledInMonth(context, month, context.dates.getDate(place.focused));
}

export interface BrnCalendarMonthOption<D> {
	readonly value: number;
	readonly month: D;
	readonly selected: boolean;
	readonly disabled: boolean;
}

export interface BrnCalendarYearOption<D> {
	readonly value: number;
	readonly month: D;
	readonly selected: boolean;
	readonly disabled: boolean;
}

export interface BrnCalendarYearSpan {
	readonly before: number | null;
	readonly after: number | null;
}

export function brnCalendarMonthOutOfRange<D>(context: BrnCalendarContext<D>, month: D): boolean {
	const { dates } = context;
	return (
		context.disabled ||
		brnCalendarBeforeMin(context, brnCalendarMonthEnd(dates, month)) ||
		brnCalendarAfterMax(context, brnCalendarMonthStart(dates, month))
	);
}

export function brnCalendarYearOutOfRange<D>(context: BrnCalendarContext<D>, date: D): boolean {
	const { dates } = context;
	const min = brnCalendarEarliest(context);
	const max = brnCalendarLatest(context);
	const year = dates.getYear(date);
	return context.disabled || (min !== null && year < dates.getYear(min)) || (max !== null && year > dates.getYear(max));
}

export function brnCalendarMonthPosition<D>(
	context: BrnCalendarContext<D>,
	shown: readonly D[],
	month: D,
): number | null {
	const position = shown.findIndex((entry) => brnCalendarSameMonth(context.dates, entry, month));
	return position === -1 ? null : position;
}

export function brnCalendarMonthsOfYear<D>(
	dates: BrnCalendarDates<D>,
	first: D,
): readonly Pick<BrnCalendarMonthOption<D>, 'value' | 'month'>[] {
	return Array.from({ length: brnMonthsInYear(dates, first) }, (_, value) => ({
		value,
		month: brnCalendarMonthStart(dates, dates.set(first, { month: value })),
	})).filter(({ value, month }) => dates.getMonth(month) === value);
}

export function brnCalendarMonthOptions<D>(
	context: BrnCalendarContext<D>,
	shown: D,
): readonly BrnCalendarMonthOption<D>[] {
	const { dates } = context;
	const first = brnCalendarMonthStart(dates, shown);
	const current = dates.getMonth(first);
	return brnCalendarMonthsOfYear(dates, first).map(({ value, month }) => ({
		value,
		month,
		selected: value === current,
		disabled: brnCalendarMonthOutOfRange(context, month),
	}));
}

export function brnCalendarYearOptions<D>(
	context: BrnCalendarContext<D>,
	shown: D,
	span: BrnCalendarYearSpan,
): readonly BrnCalendarYearOption<D>[] {
	const { dates } = context;
	const first = brnCalendarMonthStart(dates, shown);
	const current = dates.getYear(first);
	const today = dates.getYear(brnCalendarNearestSupported(context, context.today));
	const navStartYear = context.navStart === null ? null : dates.getYear(context.navStart);
	const navEndYear = context.navEnd === null ? null : dates.getYear(context.navEnd);
	const startYear =
		span.before === null
			? (navStartYear ?? today)
			: Math.max(today - Math.max(span.before, 0), navStartYear ?? -Infinity);
	const endYear =
		span.after === null ? (navEndYear ?? today) : Math.min(today + Math.max(span.after, 0), navEndYear ?? Infinity);
	const from = Math.min(startYear, current);
	const to = Math.max(endYear, current);
	return Array.from({ length: to - from + 1 }, (_, index) => {
		const value = from + index;
		const month = brnCalendarInYear(dates, first, value);
		return { value, month, selected: value === current, disabled: brnCalendarYearOutOfRange(context, month) };
	});
}
