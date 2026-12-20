import { BrnZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { type BrnCalendarMatchers, brnCalendarDateMatches } from './model/brn-calendar-matchers';

const honolulu = new BrnZonedDateAdapter('Pacific/Honolulu');
const day = (date: number): Date =>
	honolulu.create({ year: 2024, month: 8, day: date, hour: 0, minute: 0, second: 0, millisecond: 0 });
const matches = (date: number, matcher: BrnCalendarMatchers<Date>): boolean =>
	brnCalendarDateMatches(honolulu, day(date), matcher);
const utc = (date: number): Date => new Date(Date.UTC(2024, 8, date));

describe('date matchers in a time zone (react-day-picker convertMatchersToTimeZone)', () => {
	describe('when argument is a date', () => {
		it('returns a TZDate instance [rdp-317]', () => {
			expect(matches(25, utc(26))).toBe(true);
			expect(matches(26, utc(26))).toBe(false);
		});

		it('uses the provided time zone offset [rdp-318]', () => {
			expect(honolulu.startOfDay(utc(26)).toISOString()).toBe('2024-09-25T10:00:00.000Z');
			expect(brnCalendarDateMatches(honolulu, honolulu.startOfDay(utc(26)), utc(26))).toBe(true);
		});
	});

	describe('when argument is a date array matcher', () => {
		it('converts each date entry to a TZDate instance [rdp-319]', () => {
			const dates = [utc(24), utc(26)];
			expect([23, 24, 25, 26].map((date) => matches(date, dates))).toEqual([true, false, true, false]);
		});
	});

	describe('when argument is a date range', () => {
		const range = { from: utc(24), to: utc(26) };

		it('converts the from date [rdp-320]', () => {
			expect(matches(23, range)).toBe(true);
			expect(matches(22, range)).toBe(false);
		});

		it('converts the to date [rdp-321]', () => {
			expect(matches(25, range)).toBe(true);
			expect(matches(26, range)).toBe(false);
		});
	});

	describe('when argument is a date interval', () => {
		const interval = { before: utc(20), after: utc(10) };

		it('converts the before date [rdp-322]', () => {
			expect(matches(18, interval)).toBe(true);
			expect(matches(19, interval)).toBe(false);
		});

		it('converts the after date [rdp-323]', () => {
			expect(matches(10, interval)).toBe(true);
			expect(matches(9, interval)).toBe(false);
		});
	});

	describe('when argument is a before matcher', () => {
		it('converts the before value [rdp-324]', () => {
			expect(matches(24, { before: utc(26) })).toBe(true);
			expect(matches(25, { before: utc(26) })).toBe(false);
		});
	});

	describe('when argument is an after matcher', () => {
		it('converts the after value [rdp-325]', () => {
			expect(matches(26, { after: utc(26) })).toBe(true);
			expect(matches(25, { after: utc(26) })).toBe(false);
		});
	});

	describe('when argument is an array of matchers', () => {
		const matchers = [{ from: utc(2), to: utc(4) }, { after: utc(26) }];

		it('converts each range entry [rdp-326]', () => {
			expect(matches(1, matchers)).toBe(true);
			expect(matches(4, matchers)).toBe(false);
		});

		it('converts each after entry [rdp-327]', () => {
			expect(matches(26, matchers)).toBe(true);
			expect(matches(25, matchers)).toBe(false);
		});
	});

	describe('when argument is undefined', () => {
		it('returns undefined [rdp-328]', () => {
			expect(matches(25, [])).toBe(false);
		});
	});

	describe('when argument is a boolean', () => {
		it('returns the same boolean value [rdp-329]', () => {
			expect(matches(25, true)).toBe(true);
			expect(matches(25, false)).toBe(false);
		});
	});

	describe('when argument is a matcher function', () => {
		it('returns the same function reference [rdp-330]', () => {
			const seen: Date[] = [];
			const matcher = (date: Date): boolean => {
				seen.push(date);
				return honolulu.getDate(date) === 25;
			};
			expect(matches(25, matcher)).toBe(true);
			expect(matches(26, matcher)).toBe(false);
			expect(seen.map((date) => date.toISOString())).toEqual(['2024-09-25T10:00:00.000Z', '2024-09-26T10:00:00.000Z']);
		});
	});
});
