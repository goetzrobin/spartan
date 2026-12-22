import { type BrnCalendarSystem, brnShiftMonthsOfFixedYear } from './calendar-system';

const DAYS_BEFORE_YEAR_ZERO = 2431;
const DAYS_PER_YEAR = 365;
const DAYS_PER_4_YEARS = 1461;
const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 13;
const PAGUME = 12;

export function brnEthiopicIsLeapYear(year: number): boolean {
	return year - Math.floor(year / 4) * 4 === 3;
}

export const brnEthiopicCalendar: BrnCalendarSystem = {
	name: 'Ethiopic',
	supportedDays: null,
	missingDay: 'throws',
	fromDayNumber: (dayNumber) => {
		const days = dayNumber - DAYS_BEFORE_YEAR_ZERO;
		const fours = Math.floor(days / DAYS_PER_4_YEARS);
		const inFour = days - fours * DAYS_PER_4_YEARS;
		const years = Math.min(Math.floor(inFour / DAYS_PER_YEAR), 3);
		const inYear = inFour - years * DAYS_PER_YEAR;
		const month = Math.floor(inYear / DAYS_PER_MONTH);
		return { year: fours * 4 + years, month, day: inYear - month * DAYS_PER_MONTH + 1 };
	},
	toDayNumber: ({ year, month, day }) => {
		const leapDays = Math.floor(year / 4);
		return DAYS_BEFORE_YEAR_ZERO + year * DAYS_PER_YEAR + leapDays + month * DAYS_PER_MONTH + day - 1;
	},
	monthsInYear: () => MONTHS_PER_YEAR,
	daysInMonth: (year, month) => {
		if (month !== PAGUME) return DAYS_PER_MONTH;
		return brnEthiopicIsLeapYear(year) ? 6 : 5;
	},
	shiftMonths: (from, months) => brnShiftMonthsOfFixedYear(MONTHS_PER_YEAR, from, months),
	shiftYears: ({ year, month }, years) => ({ year: year + years, month }),
};
