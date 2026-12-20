import { nativeDates } from './brn-calendar-native.test';
import {
	type BrnCalendarDayOfWeek,
	brnCalendarRangeContainsMatchers,
	brnCalendarRangeOverlaps,
} from './model/brn-calendar-matchers';

const sunday = new Date(2024, 8, 1);
const monday = new Date(2024, 8, 2);
const tuesday = new Date(2024, 8, 3);
const wednesday = new Date(2024, 8, 4);
const thursday = new Date(2024, 8, 5);
const friday = new Date(2024, 8, 6);
const saturday = new Date(2024, 8, 7);
const nextWeekSunday = new Date(2024, 8, 8);

describe('a range that holds a matched day (react-day-picker rangeContainsModifiers)', () => {
	const testRange = { from: monday, to: saturday };

	describe('when the matcher is a boolean', () => {
		const matcher = true;
		const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
		it('should return the boolean [rdp-345]', () => {
			expect(result).toBe(matcher);
		});
	});

	describe('when matching a single date', () => {
		it('should return true when matching a date in the range [rdp-346]', () => {
			const matcher = thursday;
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "from" date [rdp-347]', () => {
			const matcher = monday;
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-348]', () => {
			const matcher = saturday;
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return false on the edge of the "from" date [rdp-349]', () => {
			const matcher = sunday;
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
		it('should return false on the edge of the "to" date [rdp-350]', () => {
			const matcher = nextWeekSunday;
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching an array of dates', () => {
		it('should return true [rdp-351]', () => {
			const matcher = [sunday, wednesday, nextWeekSunday];
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return false [rdp-352]', () => {
			const matcher = [sunday, nextWeekSunday];
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching date range', () => {
		it('should return true when matching the "from" date [rdp-353]', () => {
			const matcher = { from: sunday, to: monday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-354]', () => {
			const matcher = { from: saturday, to: nextWeekSunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});

		it('should return true when date range contains matcher [rdp-355]', () => {
			const matcher = { from: tuesday, to: thursday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matcher contains date range [rdp-356]', () => {
			const matcher = { from: sunday, to: nextWeekSunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});

		it('should return false on the edge of the "from" date [rdp-357]', () => {
			const matcher = { from: new Date(2000, 1, 1), to: sunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
		it('should return false on the edge of the "to" date [rdp-358]', () => {
			const matcher = { from: nextWeekSunday, to: new Date(2077, 1, 1) };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
		it('should return false if matcher is an incomplete date range [rdp-359]', () => {
			const matcher = { from: monday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching the day of week', () => {
		it('should return true [rdp-360]', () => {
			const matcher: BrnCalendarDayOfWeek = {
				dayOfWeek: [monday.getDay()],
			};
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return false [rdp-361]', () => {
			const matcher: BrnCalendarDayOfWeek = {
				dayOfWeek: [sunday.getDay()],
			};
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching date interval (closed)', () => {
		it('should return true when matching the "from" date [rdp-362]', () => {
			const matcher = { after: sunday, before: tuesday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-363]', () => {
			const matcher = { after: friday, before: nextWeekSunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});

		it('should return true when date range contains matcher [rdp-364]', () => {
			const matcher = { after: tuesday, before: thursday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matcher contains date range [rdp-365]', () => {
			const matcher = { after: sunday, before: nextWeekSunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});

		it('should return false on the edge of the "from" date [rdp-366]', () => {
			const matcher = { after: new Date(2000, 1, 1), before: monday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
		it('should return false on the edge of the "to" date [rdp-367]', () => {
			const matcher = { after: saturday, before: new Date(2077, 1, 1) };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching date interval (open)', () => {
		it('should return true when matching the "from" date [rdp-368]', () => {
			const matcher = { before: tuesday, after: saturday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-369]', () => {
			const matcher = { before: monday, after: friday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return false when date range is not part of the matcher [rdp-370]', () => {
			const matcher = { before: monday, after: saturday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching the date after', () => {
		it('should return true when matching the "from" date [rdp-371]', () => {
			const matcher = { after: sunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-372]', () => {
			const matcher = { after: friday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});

		it('should return false [rdp-373]', () => {
			const matcher = { after: saturday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when matching the date before', () => {
		it('should return true when matching the "from" date [rdp-374]', () => {
			const matcher = { before: tuesday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-375]', () => {
			const matcher = { before: nextWeekSunday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});

		it('should return false [rdp-376]', () => {
			const matcher = { before: monday };
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});

	describe('when the matcher is a function', () => {
		it('should return true when matching the "from" date [rdp-377]', () => {
			const matcher = (date: Date) => date.getTime() === monday.getTime();
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return true when matching the "to" date [rdp-378]', () => {
			const matcher = (date: Date) => date.getTime() === saturday.getTime();
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(true);
		});
		it('should return false [rdp-379]', () => {
			const matcher = (date: Date) => date.getTime() === nextWeekSunday.getTime();
			const result = brnCalendarRangeContainsMatchers(nativeDates, testRange, [matcher]);
			expect(result).toBe(false);
		});
	});
});

describe('two ranges that overlap (react-day-picker rangeOverlaps)', () => {
	const leftRange = { from: monday, to: saturday };

	it('should return true when matching the "from" date [rdp-385]', () => {
		const rightRange = { from: sunday, to: monday };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(true);
	});

	it('should return true when matching the "to" date [rdp-386]', () => {
		const rightRange = { from: saturday, to: nextWeekSunday };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(true);
	});

	it('should return true when left date range contains right date range [rdp-387]', () => {
		const rightRange = { from: tuesday, to: thursday };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(true);
	});

	it('should return true when right date range contains left date range [rdp-388]', () => {
		const rightRange = { from: sunday, to: nextWeekSunday };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(true);
	});

	it('should return true when a date range is inverted [rdp-389]', () => {
		const rightRange = { to: sunday, from: nextWeekSunday };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(true);
	});

	it('should return false on the edge of the "from" date [rdp-390]', () => {
		const rightRange = { from: new Date(2000, 1, 1), to: sunday };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(false);
	});

	it('should return false on the edge of the "to" date [rdp-391]', () => {
		const rightRange = { from: nextWeekSunday, to: new Date(2077, 1, 1) };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(false);
	});

	it('should return false when a date range is inverted [rdp-392]', () => {
		const rightRange = { to: nextWeekSunday, from: new Date(2077, 1, 1) };
		const result = brnCalendarRangeOverlaps(nativeDates, leftRange, rightRange);
		expect(result).toBe(false);
	});
});
