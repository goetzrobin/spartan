import {
	type BrnCalendarDay,
	type BrnCalendarMonth,
	type BrnCalendarSystem,
	brnShiftMonthsOfFixedYear,
} from './calendar-system';
import { BRN_HIJRI_MONTH_STARTS } from './hijri-month-starts';

const DAY_NUMBER_OF_TABLE_ZERO = 678575;
const FIRST_YEAR = 1343;
const MONTHS_PER_YEAR = 12;
const LONGEST_MONTH = 30;
const MEAN_MONTH = 29.530588;
const LAST_MONTH = BRN_HIJRI_MONTH_STARTS.length - 2;

function startOf(index: number): number {
	return DAY_NUMBER_OF_TABLE_ZERO + (BRN_HIJRI_MONTH_STARTS[index] ?? Number.NaN);
}

const FIRST_DAY = startOf(0);
const LAST_DAY = startOf(LAST_MONTH + 1) - 1;

function indexOf({ year, month }: BrnCalendarMonth): number {
	return (year - FIRST_YEAR) * MONTHS_PER_YEAR + month;
}

function monthAt(index: number): BrnCalendarMonth {
	return brnShiftMonthsOfFixedYear(MONTHS_PER_YEAR, { year: FIRST_YEAR, month: 0 }, index);
}

function lengthOf(index: number): number {
	return startOf(index + 1) - startOf(index);
}

function clamped(value: number, first: number, last: number): number {
	return Math.min(Math.max(value, first), last);
}

function fromDayNumber(dayNumber: number): BrnCalendarDay {
	const supported = clamped(dayNumber, FIRST_DAY, LAST_DAY);
	const estimate = Math.round((supported - FIRST_DAY) / MEAN_MONTH);
	const near = [estimate + 1, estimate, estimate - 1].map((index) => clamped(index, 0, LAST_MONTH));
	const index = near.find((each) => startOf(each) <= supported) ?? 0;
	return { ...monthAt(index), day: supported - startOf(index) + 1 };
}

function toDayNumber(date: BrnCalendarDay): number {
	const index = indexOf(date);
	if (index < 0) return FIRST_DAY;
	return index > LAST_MONTH ? LAST_DAY : startOf(index) + date.day - 1;
}

export const brnHijriCalendar: BrnCalendarSystem = {
	name: 'Hijri',
	supportedDays: { first: FIRST_DAY, last: LAST_DAY },
	missingDay: 'moves-to-nearest',
	fromDayNumber,
	toDayNumber,
	monthsInYear: () => MONTHS_PER_YEAR,
	daysInMonth: (year, month) => {
		const index = indexOf({ year, month });
		return index < 0 || index > LAST_MONTH ? LONGEST_MONTH : lengthOf(index);
	},
	shiftMonths: (from, months) => brnShiftMonthsOfFixedYear(MONTHS_PER_YEAR, from, months),
	shiftYears: ({ year, month }, years) => ({ year: year + years, month }),
};
