import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { brnCalendarControlOptions } from './brn-calendar-control';
import type { BrnCalendarValue } from './model/brn-calendar-selection';

const native = new BrnNativeDateAdapter();
const bad = new Date(Number.NaN);
const ok = new Date(2025, 5, 15);
const later = new Date(2025, 5, 20);

const comparesInvalidAsEqual = Object.assign(Object.create(native) as BrnNativeDateAdapter, {
	compare: (a: Date, b: Date) => (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) ? 0 : native.compare(a, b)),
});

describe.each([
	['the native adapter', native],
	['an adapter whose compare gives 0 for an invalid date, as Luxon', comparesInvalidAsEqual],
])('the value of a calendar with an invalid date, %s', (_name, dates) => {
	const { equal, filled } = brnCalendarControlOptions(dates);

	it.each<[string, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date', bad, ok],
		['a list', [bad], [ok]],
		['a range', { start: ok, end: bad }, { start: ok, end: later }],
	])('differs from a value with a valid one: %s', (_kind, invalid, valid) => {
		expect(equal(invalid, valid)).toBe(false);
		expect(equal(valid, invalid)).toBe(false);
	});

	it.each<[string, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date', bad, null],
		['another invalid date', bad, new Date(Number.NaN)],
		['a list', [bad, ok], [ok]],
		['a range', { start: ok, end: bad }, { start: ok, end: null }],
	])('is the same as the value without it: %s', (_kind, invalid, without) => {
		expect(equal(invalid, without)).toBe(true);
	});

	it('is not filled by an invalid date alone', () => {
		expect(filled?.(bad)).toBe(false);
		expect(filled?.([bad])).toBe(false);
		expect(filled?.({ start: bad, end: null })).toBe(false);
		expect(filled?.([bad, ok])).toBe(true);
	});
});
