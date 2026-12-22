import { type BrnCalendarDay, brnClampDay } from './calendar-system';
import { brnGregorianDay, brnGregorianDayNumber } from './gregorian-day-number';
import {
	brnHebrewCalendar,
	brnHebrewDaysInYear,
	brnHebrewIsLeapYear,
	brnHebrewMonthName,
	brnHebrewMonthOfSerial,
	brnHebrewMonthSerial,
	brnHebrewNewYear,
} from './hebrew-calendar';

const hebrewOf = (year: number, month: number, day: number): BrnCalendarDay =>
	brnHebrewCalendar.fromDayNumber(brnGregorianDayNumber({ year, month, day }));

const gregorianOf = (hebrew: BrnCalendarDay): BrnCalendarDay => brnGregorianDay(brnHebrewCalendar.toDayNumber(hebrew));

describe('hebrew calendar math', () => {
	it('knows leap years [rdp-809]', () => {
		expect(brnHebrewIsLeapYear(5784)).toBe(true);
		expect(brnHebrewIsLeapYear(5785)).toBe(false);
	});

	it('getMonthCode returns correct code [rdp-810]', () => {
		expect(brnHebrewMonthName({ year: 5785, month: 0 })).toBe('tishrei');
	});

	it('daysInHebrewMonth returns correct length [rdp-811]', () => {
		expect(brnHebrewCalendar.daysInMonth(5785, 0)).toBe(30);
	});

	it('monthsInHebrewYear handles leap and common years [rdp-812]', () => {
		expect(brnHebrewCalendar.monthsInYear(5784)).toBe(13);
		expect(brnHebrewCalendar.monthsInYear(5785)).toBe(12);
	});

	it('roshHashanah difference equals length of previous year [rdp-814]', () => {
		expect(brnHebrewNewYear(5785) - brnHebrewNewYear(5784)).toBe(brnHebrewDaysInYear(5784));
	});
});

describe('hebrew absolute conversions', () => {
	it('converts gregorian dates to hebrew and back [rdp-815]', () => {
		const hebrew = hebrewOf(2024, 9, 3);
		expect(hebrew).toEqual({ year: 5785, month: 0, day: 1 });
		expect(gregorianOf(hebrew)).toEqual({ year: 2024, month: 9, day: 3 });
	});

	it('round-trips a leap month date [rdp-816]', () => {
		const hebrew = hebrewOf(2024, 3, 23);
		expect(hebrew.year).toBe(5784);
		expect(brnHebrewMonthName(hebrew)).toBe('nisan');
		expect(hebrew.day).toBe(15);
		expect(gregorianOf(hebrew)).toEqual({ year: 2024, month: 3, day: 23 });
	});

	it('rollover around rosh hashanah [rdp-817]', () => {
		const before = hebrewOf(2024, 9, 2);
		expect(brnHebrewMonthName(before)).toBe('elul');
		expect(before.day).toBeGreaterThan(0);
		const next = hebrewOf(2024, 9, 3);
		expect(next.year).toBe(before.year + 1);
		expect(brnHebrewMonthName(next)).toBe('tishrei');
		expect(next.day).toBe(1);
	});

	it('leap year transitions across adar months [rdp-818]', () => {
		expect(brnHebrewMonthName(hebrewOf(2024, 1, 12))).toBe('adar-1');
		expect(brnHebrewMonthName(hebrewOf(2024, 2, 12))).toBe('adar');
		expect(brnHebrewMonthName(hebrewOf(2024, 3, 12))).toBe('nisan');
	});

	it('conversion boundaries for past and future [rdp-819]', () => {
		expect(gregorianOf(hebrewOf(1900, 0, 1))).toEqual({ year: 1900, month: 0, day: 1 });
		expect(gregorianOf(hebrewOf(2300, 0, 1))).toEqual({ year: 2300, month: 0, day: 1 });
	});

	it('turns a day of the Gregorian year 10 into a Hebrew day and back', () => {
		expect(gregorianOf(hebrewOf(10, 0, 15))).toEqual({ year: 10, month: 0, day: 15 });
	});
});

describe('hebrew serial helpers', () => {
	it('clamps invalid day when switching month [rdp-822]', () => {
		const date = brnClampDay(brnHebrewCalendar, brnHebrewMonthOfSerial(0), 40);
		expect(date.day).toBeLessThanOrEqual(brnHebrewCalendar.daysInMonth(date.year, date.month));
	});

	it('monthsSinceEpoch round trip [rdp-823]', () => {
		for (const hebrew of [hebrewOf(2024, 3, 23), hebrewOf(1990, 0, 1), hebrewOf(1500, 5, 15)]) {
			const month = brnHebrewMonthOfSerial(brnHebrewMonthSerial(hebrew));
			expect(brnClampDay(brnHebrewCalendar, month, hebrew.day)).toEqual(hebrew);
		}
	});

	it('monthsSinceEpoch handles negative indices [rdp-824]', () => {
		const previous = brnHebrewMonthOfSerial(-1);
		expect(previous.year).toBe(0);
		expect(previous.month).toBeGreaterThanOrEqual(0);
	});

	it('clampHebrewDay returns original day when valid [rdp-825]', () => {
		const hebrew = hebrewOf(2024, 3, 10);
		expect(brnClampDay(brnHebrewCalendar, hebrew, hebrew.day).day).toBe(hebrew.day);
	});

	it('clampHebrewDay returns month maximum [rdp-826]', () => {
		const cheshvan = { year: 5785, month: 1 };
		expect(brnClampDay(brnHebrewCalendar, cheshvan, 30).day).toBe(brnHebrewCalendar.daysInMonth(5785, 1));
		expect(brnClampDay(brnHebrewCalendar, { year: 5784, month: 1 }, 30).day).toBe(29);
	});
});

describe('hebrew calendar math, where upstream asserts wrong lengths', () => {
	it('computes days in year: 355 days in 5785, not 354 [rdp-808]', () => {
		expect(brnHebrewDaysInYear(5784)).toBe(383);
		expect(brnHebrewDaysInYear(5785)).toBe(355);
	});

	it('daysInHebrewMonth reflects deficient and complete years: 5782 and 5775 are regular [rdp-813]', () => {
		expect(brnHebrewCalendar.daysInMonth(5782, 1)).toBe(29);
		expect(brnHebrewCalendar.daysInMonth(5782, 2)).toBe(30);
		expect(brnHebrewCalendar.daysInMonth(5775, 1)).toBe(29);
		expect(brnHebrewCalendar.daysInMonth(5775, 2)).toBe(30);
		expect(brnHebrewCalendar.daysInMonth(5785, 1)).toBe(30);
		expect(brnHebrewCalendar.daysInMonth(5784, 2)).toBe(29);
	});

	it('reads 1 December 2024 as 30 Cheshvan 5785, where upstream reads 1 Kislev', () => {
		expect(hebrewOf(2024, 11, 1)).toEqual({ year: 5785, month: 1, day: 30 });
	});
});
