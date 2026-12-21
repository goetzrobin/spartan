import { type BrnCalendarDay, brnDayNumberOf } from './calendar-system';
import { brnEthiopicCalendar, brnEthiopicIsLeapYear } from './ethiopic-calendar';
import { brnEthiopicNumerals } from './ethiopic-numerals';
import { brnGregorianDay, brnGregorianDayNumber } from './gregorian-day-number';

const ethiopicOf = (year: number, month: number, day: number): BrnCalendarDay =>
	brnEthiopicCalendar.fromDayNumber(brnGregorianDayNumber({ year, month, day }));

const gregorianOf = (year: number, month: number, day: number): BrnCalendarDay =>
	brnGregorianDay(brnDayNumberOf(brnEthiopicCalendar, { year, month: month - 1, day }));

describe('isEthiopicLeapYear', () => {
	it('should return true for leap years [rdp-757]', () => {
		expect(brnEthiopicIsLeapYear(2003)).toBe(true);
		expect(brnEthiopicIsLeapYear(2007)).toBe(true);
		expect(brnEthiopicIsLeapYear(2011)).toBe(true);
		expect(brnEthiopicIsLeapYear(2015)).toBe(true);
	});

	it('should return false for non-leap years [rdp-758]', () => {
		expect(brnEthiopicIsLeapYear(2001)).toBe(false);
		expect(brnEthiopicIsLeapYear(2002)).toBe(false);
		expect(brnEthiopicIsLeapYear(2004)).toBe(false);
		expect(brnEthiopicIsLeapYear(2005)).toBe(false);
	});
});

describe('toEthiopicDate', () => {
	it('converts March 9, 2024 to Ethiopic date correctly [rdp-759]', () => {
		expect(ethiopicOf(2024, 2, 9)).toEqual({ year: 2016, month: 5, day: 30 });
	});

	it('converts January 1, 2024 to Ethiopic date correctly [rdp-760]', () => {
		expect(ethiopicOf(2024, 0, 1)).toEqual({ year: 2016, month: 3, day: 22 });
	});

	it('converts Ethiopian New Year (September 11, 2023) to Ethiopic date correctly [rdp-761]', () => {
		expect(ethiopicOf(2023, 8, 11)).toEqual({ year: 2015, month: 12, day: 6 });
	});

	it('converts Ethiopian New Year (September 10, 2024) to Ethiopic date correctly [rdp-762]', () => {
		expect(ethiopicOf(2024, 8, 10)).toEqual({ year: 2016, month: 12, day: 5 });
	});

	it('handles Gregorian leap year February 29, 2024 correctly [rdp-763]', () => {
		expect(ethiopicOf(2024, 1, 29)).toEqual({ year: 2016, month: 5, day: 21 });
	});

	it('converts September 11, 2024 (Ethiopian New Year) correctly [rdp-764]', () => {
		expect(ethiopicOf(2024, 8, 11)).toEqual({ year: 2017, month: 0, day: 1 });
	});

	it('handles January 1, 1900 correctly [rdp-765]', () => {
		expect(ethiopicOf(1900, 0, 1)).toEqual({ year: 1892, month: 3, day: 23 });
	});

	it('handles June 15, 1800 correctly [rdp-766]', () => {
		expect(ethiopicOf(1800, 5, 15)).toEqual({ year: 1792, month: 9, day: 9 });
	});
});

describe('toGregorianDate', () => {
	it('convert an Ethiopic date to the correct Gregorian date [rdp-767]', () => {
		expect(gregorianOf(2015, 1, 1)).toEqual({ year: 2022, month: 8, day: 11 });
	});

	it('handle leap years correctly [rdp-768]', () => {
		expect(gregorianOf(2015, 13, 6)).toEqual({ year: 2023, month: 8, day: 11 });
	});

	it('handle the last day of the year correctly [rdp-769]', () => {
		expect(gregorianOf(2014, 13, 5)).toEqual({ year: 2022, month: 8, day: 10 });
	});

	it('handle the first day of the year correctly [rdp-770]', () => {
		expect(gregorianOf(2014, 1, 1)).toEqual({ year: 2021, month: 8, day: 11 });
	});

	it('handle invalid dates gracefully [rdp-771]', () => {
		expect(() => gregorianOf(2015, 14, 1)).toThrow(
			'Month 13 does not exist in the Ethiopic year 2015. Months count from 0 and this year has 13. Fix: pass a `month` from 0 to 12.',
		);
	});

	it('handle edge cases for month and day values [rdp-772]', () => {
		expect(gregorianOf(2014, 13, 1)).toEqual({ year: 2022, month: 8, day: 6 });
		expect(gregorianOf(2015, 1, 30)).toEqual({ year: 2022, month: 9, day: 10 });
	});
});

describe('formatNumber', () => {
	it.each([
		[1, '፩'],
		[10, '፲'],
		[12, '፲፪'],
		[21, '፳፩'],
		[100, '፻'],
		[1000, '፲፻'],
		[10000, '፼'],
		[1998, '፲፱፻፺፰'],
		[2000, '፳፻'],
		[2002, '፳፻፪'],
		[140000, '፲፬፼'],
		[123, '፻፳፫'],
		[1234, '፲፪፻፴፬'],
		[38965, '፫፼፹፱፻፷፭'],
	])('formats %i using Ethiopian numerals [rdp-716]', (value, expected) => {
		expect(brnEthiopicNumerals(value)).toBe(expected);
	});

	it.each([
		[0, '-'],
		[-123, '-፻፳፫'],
		[-1234, '-፲፪፻፴፬'],
	])('formats %i, which has no Ethiopian numeral of its own, with a dash', (value, expected) => {
		expect(brnEthiopicNumerals(value)).toBe(expected);
	});
});
