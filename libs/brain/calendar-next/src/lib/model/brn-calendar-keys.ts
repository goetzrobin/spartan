import type { BrnModifierKey, BrnTextDirection } from '@spartan-ng/brain/core';
import {
	brnCalendarEarliest,
	brnCalendarLatest,
	type BrnCalendarLimits,
	brnCalendarResolve,
	type BrnCalendarSearchStep,
	brnCalendarWithin,
} from './brn-calendar-availability';
import {
	BRN_CALENDAR_DAYS_PER_WEEK,
	brnCalendarCompareDays,
	brnCalendarMonthEnd,
	brnCalendarMonthStart,
	brnCalendarSameDay,
	brnCalendarSameMonth,
	brnCalendarShiftDays,
	brnCalendarShiftMonths,
	brnCalendarShiftYears,
	brnCalendarWeekEnd,
	brnCalendarWeekStart,
} from './brn-calendar-dates';
import type { BrnCalendarContext } from './brn-calendar-model';

export interface BrnCalendarKeyMove<D> {
	readonly target: D;
	readonly step: BrnCalendarSearchStep;
	readonly limits: BrnCalendarLimits<D>;
}

function homeEndStart<D>(context: BrnCalendarContext<D>, date: D): D {
	switch (context.homeEndScope) {
		case 'week': {
			return brnCalendarWeekStart(context.dates, date, context.weekStartsOn);
		}
		case 'month': {
			return brnCalendarMonthStart(context.dates, date);
		}
	}
}

function homeEndEnd<D>(context: BrnCalendarContext<D>, date: D): D {
	switch (context.homeEndScope) {
		case 'week': {
			return brnCalendarWeekEnd(context.dates, date, context.weekStartsOn);
		}
		case 'month': {
			return brnCalendarMonthEnd(context.dates, date);
		}
	}
}

function endedAt<D>(
	context: BrnCalendarContext<D>,
	from: D,
	target: D,
	missed: boolean,
	step: BrnCalendarSearchStep,
): D {
	const { dates, supported } = context;
	if (supported === null) return target;
	const end = step < 0 ? supported.first : supported.last;
	const limit = step < 0 ? brnCalendarEarliest(context) : brnCalendarLatest(context);
	const ends = limit !== null && brnCalendarSameDay(dates, limit, end);
	if (!missed && (!ends || brnCalendarResolve(context, target, step) !== null)) return target;
	const inward = brnCalendarResolve(context, brnCalendarShiftDays(dates, end, step), step);
	return inward !== null && brnCalendarCompareDays(dates, inward, from) * step > 0 ? inward : from;
}

function shiftedMonths<D>(context: BrnCalendarContext<D>, date: D, step: BrnCalendarSearchStep): D {
	const target = brnCalendarShiftMonths(context.dates, date, step);
	return endedAt(context, date, target, brnCalendarSameMonth(context.dates, target, date), step);
}

function shiftedYears<D>(context: BrnCalendarContext<D>, date: D, step: BrnCalendarSearchStep): D {
	const { dates } = context;
	const target = brnCalendarShiftYears(dates, date, step);
	return endedAt(context, date, target, dates.getYear(target) !== dates.getYear(date) + step, step);
}

function shiftedKeyMove<D>(
	context: BrnCalendarContext<D>,
	key: string,
	date: D,
	forward: BrnCalendarSearchStep,
): BrnCalendarKeyMove<D> | null {
	const month = (step: BrnCalendarSearchStep): BrnCalendarKeyMove<D> => ({
		target: shiftedMonths(context, date, step),
		step,
		limits: context,
	});
	const year = (step: BrnCalendarSearchStep): BrnCalendarKeyMove<D> => ({
		target: shiftedYears(context, date, step),
		step,
		limits: context,
	});
	switch (key) {
		case 'ArrowRight': {
			return month(forward);
		}
		case 'ArrowLeft': {
			return month(forward === 1 ? -1 : 1);
		}
		case 'ArrowDown':
		case 'PageDown': {
			return year(1);
		}
		case 'ArrowUp':
		case 'PageUp': {
			return year(-1);
		}
	}
	return null;
}

export function brnCalendarKeyMove<D>(
	context: BrnCalendarContext<D>,
	key: string,
	modifiers: readonly BrnModifierKey[],
	date: D,
	direction: BrnTextDirection,
): BrnCalendarKeyMove<D> | null {
	const { dates } = context;
	const forward: BrnCalendarSearchStep = direction === 'rtl' ? -1 : 1;
	if (modifiers.length > 0) {
		return modifiers.length === 1 && modifiers[0] === 'Shift' ? shiftedKeyMove(context, key, date, forward) : null;
	}
	const start = homeEndStart(context, date);
	const end = homeEndEnd(context, date);
	const span = brnCalendarWithin(context, start, end);
	switch (key) {
		case 'ArrowRight': {
			return { target: brnCalendarShiftDays(dates, date, forward), step: forward, limits: context };
		}
		case 'ArrowLeft': {
			return { target: brnCalendarShiftDays(dates, date, -forward), step: forward === 1 ? -1 : 1, limits: context };
		}
		case 'ArrowDown': {
			return { target: brnCalendarShiftDays(dates, date, BRN_CALENDAR_DAYS_PER_WEEK), step: 1, limits: context };
		}
		case 'ArrowUp': {
			return { target: brnCalendarShiftDays(dates, date, -BRN_CALENDAR_DAYS_PER_WEEK), step: -1, limits: context };
		}
		case 'Home': {
			return { target: start, step: 1, limits: span };
		}
		case 'End': {
			return { target: end, step: -1, limits: span };
		}
		case 'PageUp': {
			return { target: shiftedMonths(context, date, -1), step: -1, limits: context };
		}
		case 'PageDown': {
			return { target: shiftedMonths(context, date, 1), step: 1, limits: context };
		}
	}
	return null;
}
