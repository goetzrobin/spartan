import { describe, expect, it } from 'vitest';
import type { BrnCalendarDates, BrnCalendarDuration } from './brn-calendar-dates';
import { brnCalendarKeyMove } from './brn-calendar-keys';
import { nextBrnCalendarState } from './brn-calendar-steps';
import { calendarContext } from './brn-calendar-table-fixture.test';
import { brnCalendarMonthCells, brnCalendarYearCells } from './brn-calendar-view-cells';
import { brnCalendarViewKeyTarget } from './brn-calendar-view-keys';
import { brnCalendarViewStepTarget } from './brn-calendar-view-steps';
import { brnCalendarMonthOptions, brnCalendarYearOptions } from './brn-calendar-views';

const MONTH = 28;
const PAIR = 25 * MONTH;
const DAY = 24 * 60 * 60 * 1000;

interface Parts {
	readonly year: number;
	readonly month: number;
	readonly day: number;
}

const lengthOf = (year: number): number => (year % 2 === 0 ? 12 : 13);

function at(year: number, month: number, day = 1): Date {
	const rest = year % 2 === 0 ? 0 : 12 * MONTH;
	return new Date((Math.floor(year / 2) * PAIR + rest + (month - 1) * MONTH + day - 1) * DAY);
}

function partsOf(date: Date): Parts {
	const days = Math.floor(date.getTime() / DAY);
	const inPair = days % PAIR;
	const second = inPair >= 12 * MONTH;
	const inYear = second ? inPair - 12 * MONTH : inPair;
	return {
		year: Math.floor(days / PAIR) * 2 + (second ? 1 : 0),
		month: Math.floor(inYear / MONTH) + 1,
		day: (inYear % MONTH) + 1,
	};
}

function added(date: Date, { days = 0, months = 0, years = 0 }: BrnCalendarDuration, sign: 1 | -1): Date {
	const { year, month, day } = partsOf(date);
	const later = year + sign * years;
	const start = at(later, Math.min(month, lengthOf(later)), day);
	return new Date(start.getTime() + sign * (months * MONTH + days) * DAY);
}

/** Even years have 12 months and odd years 13, each of 28 days. */
const DATES: BrnCalendarDates<Date> = {
	add: (date, duration) => added(date, duration, 1),
	subtract: (date, duration) => added(date, duration, -1),
	set: (date, values) => {
		const { year, month, day } = partsOf(date);
		return at(values.year ?? year, values.month === undefined ? month : values.month + 1, values.day ?? day);
	},
	compare: (a, b) => a.getTime() - b.getTime(),
	getYear: (date) => partsOf(date).year,
	getMonth: (date) => partsOf(date).month - 1,
	monthsInYear: (date) => lengthOf(partsOf(date).year),
	getDate: (date) => partsOf(date).day,
	getDay: (date) => Math.floor(date.getTime() / DAY) % 7,
	startOfMonth: (date) => at(partsOf(date).year, partsOf(date).month),
	endOfMonth: (date) => at(partsOf(date).year, partsOf(date).month, MONTH),
	startOfDay: (date) => new Date(Math.floor(date.getTime() / DAY) * DAY),
	getIsoDay: (date) => date.toISOString().slice(0, 10),
	supportedDates: () => null,
};

const context = calendarContext({ dates: DATES, today: at(101, 5, 10) });
const months = (cursor: Date) => ({ kind: 'months', focused: cursor, month: cursor, cursor }) as const;
const years = (cursor: Date) => ({ kind: 'years', focused: cursor, month: cursor, cursor }) as const;
const told = (date: Date | null | undefined): Parts | null =>
	date === null || date === undefined ? null : partsOf(date);

describe('a calendar whose years do not all have 12 months', () => {
	it('lists every month of the year in the month select and in the month view', () => {
		expect(brnCalendarMonthOptions(context, at(101, 3)).map(({ month }) => told(month)?.month)).toEqual([
			1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
		]);
		expect(brnCalendarMonthOptions(context, at(100, 3))).toHaveLength(12);
		expect(brnCalendarMonthCells(context, at(101, 3), at(101, 3))).toHaveLength(13);
		expect(brnCalendarMonthCells(context, at(100, 3), at(100, 3))).toHaveLength(12);
	});

	it.each(['ArrowDown', 'PageDown'])('moves one year on with Shift and %s, to the same month', (key) => {
		const moved = (date: Date) => told(brnCalendarKeyMove(context, key, ['Shift'], date, 'ltr')?.target);
		expect(moved(at(101, 5, 10))).toEqual({ year: 102, month: 5, day: 10 });
		expect(moved(at(100, 5, 10))).toEqual({ year: 101, month: 5, day: 10 });
		expect(moved(at(101, 13, 10))).toEqual({ year: 102, month: 12, day: 10 });
	});

	it.each(['ArrowUp', 'PageUp'])('moves one year back with Shift and %s, to the same month', (key) => {
		const moved = (date: Date) => told(brnCalendarKeyMove(context, key, ['Shift'], date, 'ltr')?.target);
		expect(moved(at(102, 5, 10))).toEqual({ year: 101, month: 5, day: 10 });
		expect(moved(at(101, 5, 10))).toEqual({ year: 100, month: 5, day: 10 });
	});

	it('goes to the last month with End, and a year on with Page Down, in the month view', () => {
		const target = (cursor: Date, key: string) => told(brnCalendarViewKeyTarget(months(cursor), context, key, 'ltr'));
		expect(target(at(101, 3), 'End')).toEqual({ year: 101, month: 13, day: 1 });
		expect(target(at(100, 3), 'End')).toEqual({ year: 100, month: 12, day: 1 });
		expect(target(at(101, 3), 'PageDown')).toEqual({ year: 102, month: 3, day: 1 });
		expect(target(at(101, 3), 'PageUp')).toEqual({ year: 100, month: 3, day: 1 });
	});

	it('moves by whole years in the year view', () => {
		const target = (key: string) => told(brnCalendarViewKeyTarget(years(at(101, 3)), context, key, 'ltr'));
		expect(target('ArrowRight')).toEqual({ year: 102, month: 3, day: 1 });
		expect(target('ArrowLeft')).toEqual({ year: 100, month: 3, day: 1 });
		expect(target('ArrowDown')).toEqual({ year: 105, month: 3, day: 1 });
		expect(target('ArrowUp')).toEqual({ year: 97, month: 3, day: 1 });
		expect(target('PageDown')).toEqual({ year: 113, month: 3, day: 1 });
		expect(target('PageUp')).toEqual({ year: 89, month: 3, day: 1 });
	});

	it('steps the views by whole years with the previous and next buttons', () => {
		expect(told(brnCalendarViewStepTarget(months(at(101, 3)), context, 1))).toEqual({ year: 102, month: 3, day: 1 });
		expect(told(brnCalendarViewStepTarget(months(at(101, 3)), context, -1))).toEqual({ year: 100, month: 3, day: 1 });
		expect(told(brnCalendarViewStepTarget(years(at(101, 3)), context, 1))).toEqual({ year: 113, month: 3, day: 1 });
		expect(told(brnCalendarViewStepTarget(years(at(101, 3)), context, -1))).toEqual({ year: 89, month: 3, day: 1 });
	});

	it('stays in the picked year from a month that year does not have', () => {
		const options = brnCalendarYearOptions(context, at(101, 13), { before: 1, after: 1 });
		expect(options.map(({ value, month }) => [value, partsOf(month).year])).toEqual([
			[100, 100],
			[101, 101],
			[102, 102],
		]);
		const cells = brnCalendarYearCells(context, at(101, 13), at(101, 13));
		expect(cells.map(({ date }) => partsOf(date).year)).toEqual(cells.map(({ value }) => value));
		const picked = nextBrnCalendarState<Date, string>(
			{ kind: 'resting', focused: at(101, 13, 10), month: at(101, 13) },
			{ type: 'year-picked', year: 102, position: 0 },
			context,
		);
		expect(picked.state).toEqual({ kind: 'resting', focused: at(102, 12, 10), month: at(102, 12) });
		const pressed = nextBrnCalendarState<Date, string>(
			years(at(101, 13)),
			{ type: 'year-cell-pressed', year: at(102, 1) },
			context,
		);
		expect(pressed.state).toMatchObject({ kind: 'months', cursor: at(102, 12) });
	});

	it('goes to the first and the last year of the page with Home and End, from a month those years do not have', () => {
		const target = (key: string) => told(brnCalendarViewKeyTarget(years(at(101, 13)), context, key, 'ltr'));
		expect(target('Home')).toEqual({ year: 96, month: 12, day: 1 });
		expect(target('End')).toEqual({ year: 107, month: 13, day: 1 });
	});
});
