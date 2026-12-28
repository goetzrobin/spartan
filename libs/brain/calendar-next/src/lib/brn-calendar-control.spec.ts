import { TestBed } from '@angular/core/testing';
import { BrnDateAdapterToken, BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { BRN_FORM_CONTROL_OPTIONS, type BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import { provideBrnCalendarControl } from './brn-calendar-control';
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
	const options = (): BrnFormControlOptions<BrnCalendarValue<Date>> =>
		TestBed.configureTestingModule({
			providers: [{ provide: BrnDateAdapterToken, useValue: dates }, provideBrnCalendarControl()],
		}).inject(BRN_FORM_CONTROL_OPTIONS) as BrnFormControlOptions<BrnCalendarValue<Date>>;

	it.each<[string, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date', bad, ok],
		['a list', [bad], [ok]],
		['a range', { start: ok, end: bad }, { start: ok, end: later }],
	])('differs from a value with a valid one: %s', (_kind, invalid, valid) => {
		const { equal } = options();
		expect(equal(invalid, valid)).toBe(false);
		expect(equal(valid, invalid)).toBe(false);
	});

	it.each<[string, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date', bad, null],
		['a list', [bad, ok], [ok]],
		['a list with nothing else', [bad], []],
		['a range', { start: ok, end: bad }, { start: ok, end: null }],
		['a range with nothing else', { start: bad, end: null }, null],
	])('differs from the value without it, so a correction counts: %s', (_kind, invalid, without) => {
		const { equal } = options();
		expect(equal(invalid, without)).toBe(false);
		expect(equal(without, invalid)).toBe(false);
	});

	it.each<[string, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date', bad, new Date(Number.NaN)],
		['a list', [bad, ok], [new Date(Number.NaN), ok]],
		['a range', { start: ok, end: bad }, { start: ok, end: new Date(Number.NaN) }],
	])('is the same as a value with another invalid one in its place: %s', (_kind, invalid, again) => {
		const { equal } = options();
		expect(equal(invalid, again)).toBe(true);
	});

	it('is not filled by an invalid date alone', () => {
		const { filled } = options();
		expect(filled?.(bad)).toBe(false);
		expect(filled?.([bad])).toBe(false);
		expect(filled?.({ start: bad, end: null })).toBe(false);
		expect(filled?.([bad, ok])).toBe(true);
	});
});
