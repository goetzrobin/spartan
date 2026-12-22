import type { BrnCalendarDay } from './calendar-system';

const DAYS_PER_YEAR = 365;
const DAYS_PER_4_YEARS = 1461;
const DAYS_PER_100_YEARS = 36524;
const DAYS_PER_400_YEARS = 146097;
const DAYS_BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const FEBRUARY = 1;

export function brnGregorianIsLeapYear(year: number): boolean {
	return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function brnGregorianDaysInMonth(year: number, month: number): number {
	return month === FEBRUARY && brnGregorianIsLeapYear(year) ? 29 : (DAYS_IN_MONTH[month] ?? 0);
}

export function brnGregorianDayNumber({ year, month, day }: BrnCalendarDay): number {
	const before = year - 1;
	const leapDays = Math.floor(before / 4) - Math.floor(before / 100) + Math.floor(before / 400);
	const leapDay = month > FEBRUARY && brnGregorianIsLeapYear(year) ? 1 : 0;
	return before * DAYS_PER_YEAR + leapDays + (DAYS_BEFORE_MONTH[month] ?? 0) + leapDay + day;
}

export function brnGregorianDay(dayNumber: number): BrnCalendarDay {
	const days = dayNumber - 1;
	const cycles = Math.floor(days / DAYS_PER_400_YEARS);
	const inCycle = days - cycles * DAYS_PER_400_YEARS;
	const centuries = Math.min(Math.floor(inCycle / DAYS_PER_100_YEARS), 3);
	const inCentury = inCycle - centuries * DAYS_PER_100_YEARS;
	const fours = Math.floor(inCentury / DAYS_PER_4_YEARS);
	const inFour = inCentury - fours * DAYS_PER_4_YEARS;
	const years = Math.min(Math.floor(inFour / DAYS_PER_YEAR), 3);
	const year = cycles * 400 + centuries * 100 + fours * 4 + years + 1;
	const starts = DAYS_BEFORE_MONTH.map((_, month) => brnGregorianDayNumber({ year, month, day: 1 }));
	const month = starts.filter((start) => start <= dayNumber).length - 1;
	return { year, month, day: dayNumber - brnGregorianDayNumber({ year, month, day: 1 }) + 1 };
}
