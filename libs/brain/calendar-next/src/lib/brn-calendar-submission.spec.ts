import { BrnJalaliDateAdapter, BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { describe, expect, it } from 'vitest';
import { type BrnCalendarMode, brnCalendarSelectionOf, brnCalendarSubmission } from './model/brn-calendar-selection';

const rules = (mode: BrnCalendarMode) => ({
	mode,
	required: false,
	min: 0,
	max: null,
	excludeDisabled: false,
	resetOnSelect: false,
});

describe('the day a calendar submits', () => {
	const jalali = new BrnJalaliDateAdapter();
	const dey = (day: number) =>
		jalali.create({ year: 1404, month: 9, day, hour: 0, minute: 0, second: 0, millisecond: 0 });

	it('is the Gregorian day in every mode, also when the calendar counts Jalali years', () => {
		const submitted = (
			mode: BrnCalendarMode,
			value: Parameters<typeof brnCalendarSelectionOf<ReturnType<typeof dey>>>[1],
		) => brnCalendarSubmission(jalali, brnCalendarSelectionOf(rules(mode), value));
		expect(submitted('single', dey(1))).toEqual(['2025-12-22']);
		expect(submitted('multiple', [dey(1), dey(3)])).toEqual(['2025-12-22', '2025-12-24']);
		expect(submitted('range', { start: dey(1), end: dey(3) })).toEqual(['2025-12-22', '2025-12-24']);
	});

	it('is empty for a date that is not valid', () => {
		const native = new BrnNativeDateAdapter();
		const invalid = brnCalendarSelectionOf(rules('single'), new Date(Number.NaN));
		expect(brnCalendarSubmission(native, invalid)).toEqual(['']);
	});
});
