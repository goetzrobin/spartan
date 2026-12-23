import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import {
	brnCalendarValidDate,
	brnCalendarValidMatchers,
	brnCalendarValidModifiers,
	brnCalendarValidValue,
	brnRequireCalendarDate,
} from './brn-calendar-valid';

const dates = new BrnNativeDateAdapter();
const bad = new Date(Number.NaN);
const ok = new Date(2025, 5, 15);
const later = new Date(2025, 5, 20);

describe('dates that count as not set', () => {
	it('leaves out an invalid date and keeps a valid one', () => {
		expect(brnCalendarValidDate(dates, bad)).toBeUndefined();
		expect(brnCalendarValidDate(dates, null)).toBeUndefined();
		expect(brnCalendarValidDate(dates, undefined)).toBeUndefined();
		expect(brnCalendarValidDate(dates, ok)).toBe(ok);
	});

	it.each([
		['one date', bad, null],
		['a list', [bad, ok, bad], [ok]],
		['the start of a range', { start: bad, end: later }, { start: null, end: later }],
		['the end of a range', { start: ok, end: bad }, { start: ok, end: null }],
		['both ends of a range', { start: bad, end: bad }, { start: null, end: null }],
	])('leaves it out of a value: %s', (_name, value, expected) => {
		expect(brnCalendarValidValue(dates, value)).toEqual(expected);
	});

	it.each([
		['null', null],
		['one date', ok],
		['a list', [ok, later]],
		['a range', { start: ok, end: null }],
	])('gives a value without an invalid date back as it is: %s', (_name, value) => {
		expect(brnCalendarValidValue(dates, value)).toBe(value);
	});

	it.each([
		['a date', bad, [false]],
		['a list', [bad, ok], [false, ok]],
		['a list in a list', [[bad, ok], later], [false, ok, later]],
		['before', { before: bad }, [false]],
		['after', { after: bad }, [false]],
		['before of an interval', { before: bad, after: ok }, [{ after: ok }]],
		['after of an interval', { before: later, after: bad }, [{ before: later }]],
		['both sides of an interval', { before: bad, after: bad }, [false]],
		['from', { from: bad, to: later }, [false]],
		['to', { from: ok, to: bad }, [false]],
	])('drops the matcher or keeps its good side: %s', (_name, matchers, expected) => {
		expect(brnCalendarValidMatchers(dates, matchers)).toEqual(expected);
	});

	it('keeps matchers that hold no invalid date', () => {
		const test = (): boolean => true;
		const kept = [true, test, ok, { dayOfWeek: 1 }, { from: ok }, { from: null, to: later }, { before: ok }];
		expect(brnCalendarValidMatchers(dates, kept)).toEqual(kept);
	});

	it('checks the matchers of every modifier', () => {
		expect(brnCalendarValidModifiers(dates, { a: { before: bad }, b: ok })).toEqual({ a: [false], b: [ok] });
	});

	it('names the input that needs a valid date', () => {
		expect(brnRequireCalendarDate(dates, 'month', undefined)).toBeUndefined();
		expect(brnRequireCalendarDate(dates, 'month', ok)).toBe(ok);
		expect(() => brnRequireCalendarDate(dates, 'month', bad)).toThrow(
			'The calendar input `month` is an invalid date. The calendar cannot find a month for it. ' +
				'Fix: pass a valid date to `month`, or `null` to leave it out.',
		);
	});
});
