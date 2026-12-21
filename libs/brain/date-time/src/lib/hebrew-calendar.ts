import type { BrnCalendarDay, BrnCalendarMonth, BrnCalendarSystem } from './calendar-system';

export type BrnHebrewMonthName =
	| 'tishrei'
	| 'cheshvan'
	| 'kislev'
	| 'tevet'
	| 'shevat'
	| 'adar-1'
	| 'adar'
	| 'nisan'
	| 'iyar'
	| 'sivan'
	| 'tamuz'
	| 'av'
	| 'elul';

const LEAP_YEAR: readonly BrnHebrewMonthName[] = [
	'tishrei',
	'cheshvan',
	'kislev',
	'tevet',
	'shevat',
	'adar-1',
	'adar',
	'nisan',
	'iyar',
	'sivan',
	'tamuz',
	'av',
	'elul',
];
const COMMON_YEAR = LEAP_YEAR.filter((name) => name !== 'adar-1');

const DAYS_BEFORE_YEAR_ONE = -1373428;
const YEARS_PER_CYCLE = 19;
const MONTHS_PER_CYCLE = 235;
const DAYS_PER_CYCLE = 6939.6896;
const PARTS_PER_HOUR = 1080;
const PARTS_PER_DAY = 24 * PARTS_PER_HOUR;
const PARTS_OF_FIRST_NEW_MOON = 5 * PARTS_PER_HOUR + 204;
const PARTS_OVER_29_DAYS = 12 * PARTS_PER_HOUR + 793;

function mod(value: number, divisor: number): number {
	return value - Math.floor(value / divisor) * divisor;
}

export function brnHebrewIsLeapYear(year: number): boolean {
	return mod(7 * year + 1, YEARS_PER_CYCLE) < 7;
}

function monthsBeforeYear(year: number): number {
	return Math.floor((MONTHS_PER_CYCLE * year - 234) / YEARS_PER_CYCLE);
}

export function brnHebrewNewYear(year: number): number {
	const months = monthsBeforeYear(year);
	const parts = PARTS_OF_FIRST_NEW_MOON + PARTS_OVER_29_DAYS * months;
	const newMoon = 1 + 29 * months + Math.floor(parts / PARTS_PER_DAY);
	const partsOfDay = mod(parts, PARTS_PER_DAY);
	const weekday = mod(newMoon, 7);
	const late =
		partsOfDay >= 19440 ||
		(weekday === 2 && partsOfDay >= 9924 && !brnHebrewIsLeapYear(year)) ||
		(weekday === 1 && partsOfDay >= 16789 && brnHebrewIsLeapYear(year - 1));
	const day = late ? newMoon + 1 : newMoon;
	return DAYS_BEFORE_YEAR_ONE + ([0, 3, 5].includes(mod(day, 7)) ? day + 1 : day);
}

export function brnHebrewDaysInYear(year: number): number {
	return brnHebrewNewYear(year + 1) - brnHebrewNewYear(year);
}

function monthsOf(year: number): readonly BrnHebrewMonthName[] {
	return brnHebrewIsLeapYear(year) ? LEAP_YEAR : COMMON_YEAR;
}

export function brnHebrewMonthName({ year, month }: BrnCalendarMonth): BrnHebrewMonthName {
	const months = monthsOf(year);
	const name = months[month];
	if (name === undefined) {
		throw new RangeError(
			`Month ${month} does not exist in the Hebrew year ${year}. Months count from 0 and this year has ${months.length}. Fix: pass a \`month\` from 0 to ${months.length - 1}.`,
		);
	}
	return name;
}

function daysInMonth(year: number, month: number): number {
	const name = brnHebrewMonthName({ year, month });
	switch (name) {
		case 'cheshvan': {
			return brnHebrewDaysInYear(year) % 10 === 5 ? 30 : 29;
		}
		case 'kislev': {
			return brnHebrewDaysInYear(year) % 10 === 3 ? 29 : 30;
		}
		case 'tishrei':
		case 'shevat':
		case 'adar-1':
		case 'nisan':
		case 'sivan':
		case 'av': {
			return 30;
		}
		case 'tevet':
		case 'adar':
		case 'iyar':
		case 'tamuz':
		case 'elul': {
			return 29;
		}
	}
}

function daysBeforeMonth(year: number, month: number): number {
	return monthsOf(year)
		.slice(0, month)
		.reduce((days, _, index) => days + daysInMonth(year, index), 0);
}

function fromDayNumber(dayNumber: number): BrnCalendarDay {
	const estimate = Math.floor(((dayNumber - DAYS_BEFORE_YEAR_ONE) * YEARS_PER_CYCLE) / DAYS_PER_CYCLE) + 2;
	const year =
		[estimate, estimate - 1, estimate - 2].find((each) => brnHebrewNewYear(each) <= dayNumber) ?? estimate - 3;
	const inYear = dayNumber - brnHebrewNewYear(year);
	const month = monthsOf(year).filter((_, index) => daysBeforeMonth(year, index) <= inYear).length - 1;
	return { year, month, day: inYear - daysBeforeMonth(year, month) + 1 };
}

export function brnHebrewMonthSerial({ year, month }: BrnCalendarMonth): number {
	return monthsBeforeYear(year) + month;
}

export function brnHebrewMonthOfSerial(serial: number): BrnCalendarMonth {
	const year = Math.floor((YEARS_PER_CYCLE * serial + 252) / MONTHS_PER_CYCLE);
	return { year, month: serial - monthsBeforeYear(year) };
}

export const brnHebrewCalendar: BrnCalendarSystem = {
	name: 'Hebrew',
	fromDayNumber,
	toDayNumber: ({ year, month, day }) => brnHebrewNewYear(year) + daysBeforeMonth(year, month) + day - 1,
	monthsInYear: (year) => monthsOf(year).length,
	daysInMonth,
	shiftMonths: (from, months) => brnHebrewMonthOfSerial(brnHebrewMonthSerial(from) + months),
	shiftYears: (from, years) => {
		const year = from.year + years;
		const name = brnHebrewMonthName(from);
		const kept = monthsOf(year).indexOf(name);
		return { year, month: kept === -1 ? monthsOf(year).indexOf('adar') : kept };
	},
};
