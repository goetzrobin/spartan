import { nativeContext, nativeDates } from './brn-calendar-native.test';
import {
	brnCalendarDateMatches,
	type BrnCalendarMatcher,
	brnCalendarRangeContainsDayOfWeek,
} from './model/brn-calendar-matchers';
import { brnCalendarRangeAfterPress, type BrnCalendarRangeRules } from './model/brn-calendar-range';

const testDay = new Date(2024, 8, 4, 15, 30);
const addDays = (date: Date, days: number): Date => nativeDates.add(date, { days });
const subDays = (date: Date, days: number): Date => nativeDates.subtract(date, { days });
const matches = (date: Date, matcher: BrnCalendarMatcher<Date>): boolean =>
	brnCalendarDateMatches(nativeDates, date, [matcher]);

describe('a day that matches (react-day-picker dateMatchModifiers)', () => {
	describe('when matching the same day', () => {
		it('should return true [rdp-332]', () => {
			expect(matches(testDay, new Date(2024, 8, 4))).toBe(true);
			expect(matches(testDay, addDays(testDay, 1))).toBe(false);
		});
	});

	describe('when matching an array of dates including the day', () => {
		it('should return true [rdp-333]', () => {
			expect(matches(testDay, [addDays(testDay, -1), new Date(testDay), addDays(testDay, 1)])).toBe(true);
			expect(matches(testDay, [addDays(testDay, -1), addDays(testDay, 1)])).toBe(false);
		});
	});

	describe('when matching date range', () => {
		it('should return true [rdp-334]', () => {
			expect(matches(testDay, { from: testDay, to: addDays(testDay, 1) })).toBe(true);
			expect(matches(subDays(testDay, 1), { from: testDay, to: addDays(testDay, 1) })).toBe(false);
		});
	});

	describe('when matching the day of week', () => {
		it('should return true [rdp-335]', () => {
			expect(matches(testDay, { dayOfWeek: [testDay.getDay()] })).toBe(true);
			expect(matches(testDay, { dayOfWeek: testDay.getDay() })).toBe(true);
			expect(matches(addDays(testDay, 1), { dayOfWeek: [testDay.getDay()] })).toBe(false);
		});
	});

	describe('when matching date interval (closed)', () => {
		it('should return true for the included day [rdp-336]', () => {
			const matcher = { before: addDays(testDay, 5), after: subDays(testDay, 3) };
			expect(matches(testDay, matcher)).toBe(true);
			expect(matches(addDays(testDay, 5), matcher)).toBe(false);
			expect(matches(subDays(testDay, 3), matcher)).toBe(false);
		});
	});

	describe('when matching date interval (open)', () => {
		const matcher = { before: subDays(testDay, 4), after: addDays(testDay, 5) };

		it('should return false [rdp-337]', () => {
			expect(matches(testDay, matcher)).toBe(false);
		});

		it('should return true for the days before [rdp-338]', () => {
			expect(matches(subDays(testDay, 8), matcher)).toBe(true);
		});

		it('should return true for the days after [rdp-339]', () => {
			expect(matches(addDays(testDay, 8), matcher)).toBe(true);
		});
	});

	it('matches no day with an empty list and takes a single matcher as it is', () => {
		expect(brnCalendarDateMatches(nativeDates, testDay, [])).toBe(false);
		expect(brnCalendarDateMatches(nativeDates, testDay, { after: subDays(testDay, 1) })).toBe(true);
	});
});

describe('a range that holds a day of the week (react-day-picker rangeContainsDayOfWeek)', () => {
	const sunday = new Date(2024, 8, 1);
	const monday = new Date(2024, 8, 2);
	const friday = new Date(2024, 8, 6);
	const saturday = new Date(2024, 8, 7);
	const nextWeekSunday = new Date(2024, 8, 8);
	type Case = [{ from: Date; to: Date }, number | number[]];

	describe('should return false', () => {
		const testCases: Case[] = [
			[{ from: monday, to: saturday }, 0],
			[{ from: monday, to: friday }, [0, 6]],
			[{ from: sunday, to: friday }, 6],
		];

		it.each(testCases)('range from $0.from to $0.to should not contain %j [rdp-343]', (range, dayOfWeek) => {
			expect(brnCalendarRangeContainsDayOfWeek(nativeDates, range, dayOfWeek)).toBe(false);
		});
	});

	describe('should return true', () => {
		const testCases: Case[] = [
			[{ from: sunday, to: saturday }, 0],
			[{ from: monday, to: friday }, 1],
			[{ from: monday, to: friday }, 2],
			[{ from: monday, to: friday }, 3],
			[{ from: monday, to: friday }, 4],
			[{ from: monday, to: friday }, 5],
			[{ from: monday, to: saturday }, 6],
			[{ from: monday, to: saturday }, [0, 6]],
			[{ from: monday, to: nextWeekSunday }, 0],
			[{ from: monday, to: nextWeekSunday }, 6],
		];

		it.each(testCases)('range from $0.from to $0.to should contain %j [rdp-344]', (range, dayOfWeek) => {
			expect(brnCalendarRangeContainsDayOfWeek(nativeDates, range, dayOfWeek)).toBe(true);
		});
	});
});

describe('a range that leaves out disabled days', () => {
	const rules: BrnCalendarRangeRules = {
		required: false,
		min: 0,
		max: null,
		excludeDisabled: true,
		resetOnSelect: true,
	};
	const started = { kind: 'started', start: new Date(2024, 8, 2) } as const;
	const press = (dateDisabled: BrnCalendarMatcher<Date>) =>
		brnCalendarRangeAfterPress(nativeContext({ dateDisabled }), rules, started, new Date(2024, 8, 7));

	it('starts again at the pressed day when a matcher of any kind closes a day of the span', () => {
		const restarted = { kind: 'started', start: new Date(2024, 8, 7) };
		expect(press(new Date(2024, 8, 4))).toEqual(restarted);
		expect(press({ dayOfWeek: 3 })).toEqual(restarted);
		expect(press({ from: new Date(2024, 8, 6), to: new Date(2024, 8, 20) })).toEqual(restarted);
		expect(press((date) => date.getDate() === 5)).toEqual(restarted);
	});

	it('completes the range when no matcher closes a day of the span', () => {
		const complete = { kind: 'complete', start: new Date(2024, 8, 2), end: new Date(2024, 8, 7) };
		expect(press({ dayOfWeek: 0 })).toEqual(complete);
		expect(press({ after: new Date(2024, 8, 7) })).toEqual(complete);
		expect(press(false)).toEqual(complete);
	});
});
