import { type BrnCalendarSystem, brnShiftMonthsOfFixedYear } from './calendar-system';
import { brnGregorianDay, brnGregorianDayNumber, brnGregorianDaysInMonth } from './gregorian-day-number';

const YEARS_BEFORE_GREGORIAN = 543;
const MONTHS_PER_YEAR = 12;

export const brnBuddhistCalendar: BrnCalendarSystem = {
	name: 'Buddhist',
	supportedDays: null,
	missingDay: 'throws',
	fromDayNumber: (dayNumber) => {
		const date = brnGregorianDay(dayNumber);
		return { ...date, year: date.year + YEARS_BEFORE_GREGORIAN };
	},
	toDayNumber: (date) => brnGregorianDayNumber({ ...date, year: date.year - YEARS_BEFORE_GREGORIAN }),
	monthsInYear: () => MONTHS_PER_YEAR,
	daysInMonth: (year, month) => brnGregorianDaysInMonth(year - YEARS_BEFORE_GREGORIAN, month),
	shiftMonths: (from, months) => brnShiftMonthsOfFixedYear(MONTHS_PER_YEAR, from, months),
	shiftYears: ({ year, month }, years) => ({ year: year + years, month }),
};
