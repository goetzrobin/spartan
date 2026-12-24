import { describe, expect, it } from 'vitest';
import { brnCalendarSameDay } from './brn-calendar-dates';
import { brnCalendarRangeOf } from './brn-calendar-range';
import {
	brnCalendarDaySelection,
	brnCalendarSelect,
	type BrnCalendarSelection,
	brnCalendarSelectionAnchor,
	brnCalendarSelectionOf,
	type BrnCalendarSelectionRules,
	brnCalendarSelectionValue,
	brnCalendarValueFilled,
	brnCalendarValueFrom,
	brnCalendarValuesMatch,
} from './brn-calendar-selection';
import { calendarContext, BRN_CALENDAR_UTC_DATES as dates, day, iso } from './brn-calendar-table-fixture.test';

const limits = calendarContext();

const sameDay = (a: Date, b: Date): boolean => brnCalendarSameDay(dates, a, b);

const rules = (overrides: Partial<BrnCalendarSelectionRules> = {}): BrnCalendarSelectionRules => ({
	mode: 'single',
	required: false,
	min: 0,
	max: null,
	excludeDisabled: false,
	resetOnSelect: true,
	...overrides,
});

const ranged = (start: Date | null, end: Date | null): BrnCalendarSelection<Date> =>
	brnCalendarSelectionOf(rules({ mode: 'range' }), { start, end });

describe('calendar selection', () => {
	describe('reading a value as the selection of a mode', () => {
		it('reads a date as the single selection and anything else as none', () => {
			expect(brnCalendarSelectionOf(rules(), day('2026-05-15'))).toEqual({
				mode: 'single',
				value: day('2026-05-15'),
				required: false,
			});
			expect(brnCalendarSelectionOf(rules(), [day('2026-05-15')]).value).toBeNull();
			expect(brnCalendarSelectionOf(rules(), { start: day('2026-05-15'), end: null }).value).toBeNull();
		});

		it('reads a list as the multiple selection and anything else as an empty list', () => {
			const multiple = rules({ mode: 'multiple', min: 1, max: 3 });
			expect(brnCalendarSelectionOf(multiple, [day('2026-05-15')])).toEqual({
				mode: 'multiple',
				value: [day('2026-05-15')],
				min: 1,
				max: 3,
			});
			expect(brnCalendarSelectionOf(multiple, day('2026-05-15')).value).toEqual([]);
			expect(brnCalendarSelectionOf(multiple, null).value).toEqual([]);
			expect(brnCalendarSelectionOf(rules({ mode: 'multiple', required: true }), null)).toMatchObject({ min: 1 });
			expect(brnCalendarSelectionOf(rules({ mode: 'multiple', required: true, min: 3 }), null)).toMatchObject({
				min: 3,
			});
		});

		it('reads a start and an end as the range selection and anything else as an empty range', () => {
			const range = rules({ mode: 'range' });
			expect(brnCalendarSelectionValue(brnCalendarSelectionOf(range, { start: day('2026-05-15'), end: null }))).toEqual(
				{
					start: day('2026-05-15'),
					end: null,
				},
			);
			expect(brnCalendarSelectionValue(brnCalendarSelectionOf(range, day('2026-05-15')))).toBeNull();
		});

		it('reads a range once as empty, started or complete', () => {
			const range = rules({ mode: 'range' });
			const from = day('2026-05-15');
			const to = day('2026-05-18');
			expect(brnCalendarSelectionOf(range, { start: null, end: null }).value).toEqual({ kind: 'empty' });
			expect(brnCalendarSelectionOf(range, null).value).toEqual({ kind: 'empty' });
			expect(brnCalendarSelectionOf(range, { start: from, end: null }).value).toEqual({ kind: 'started', start: from });
			expect(brnCalendarSelectionOf(range, { start: from, end: to }).value).toEqual({
				kind: 'complete',
				start: from,
				end: to,
			});
		});

		it('reads an end without a start as a complete range of that one day', () => {
			const lone = brnCalendarSelectionOf(rules({ mode: 'range' }), { start: null, end: day('2026-05-18') });
			expect(lone.value).toEqual({ kind: 'complete', start: day('2026-05-18'), end: day('2026-05-18') });
			expect(brnCalendarSelectionAnchor(lone)).toEqual(day('2026-05-18'));
			expect(brnCalendarDaySelection(dates, lone, day('2026-05-18'))).toEqual({
				selected: true,
				rangeStart: true,
				rangeEnd: true,
				rangeMiddle: false,
			});
			expect(brnCalendarDaySelection(dates, lone, day('2026-05-17')).rangeMiddle).toBe(false);
			const next = brnCalendarSelect(limits, lone, day('2026-05-10'));
			expect(next === null ? null : brnCalendarSelectionValue(next)).toEqual({ start: day('2026-05-10'), end: null });
		});
	});

	describe('range', () => {
		const pressed = (start: string | null, end: string | null, date: string) => {
			const next = brnCalendarSelect(
				limits,
				ranged(start === null ? null : day(start), end === null ? null : day(end)),
				day(date),
			);
			if (next?.mode !== 'range') throw new Error('a range press keeps the range mode');
			const value = brnCalendarRangeOf(next.value);
			return [value.start, value.end].map((date) => (date === null ? null : iso(date)));
		};

		it('starts a range, ends it after the start, swaps a day before the start and restarts a full range', () => {
			expect(pressed(null, null, '2026-05-20')).toEqual(['2026-05-20', null]);
			expect(pressed('2026-05-15', null, '2026-05-20')).toEqual(['2026-05-15', '2026-05-20']);
			expect(pressed('2026-05-25', null, '2026-05-20')).toEqual(['2026-05-20', '2026-05-25']);
			expect(pressed('2026-05-20', null, '2026-05-20')).toEqual(['2026-05-20', '2026-05-20']);
			expect(pressed('2026-05-15', '2026-05-25', '2026-05-20')).toEqual(['2026-05-20', null]);
			expect(pressed(null, '2026-05-25', '2026-05-20')).toEqual(['2026-05-20', null]);
		});

		it('marks the start, the end and the days between, and selects only the two ends', () => {
			const selection = ranged(day('2026-05-15'), day('2026-05-18'));
			const marks = (date: string) => brnCalendarDaySelection(dates, selection, day(date));
			expect(marks('2026-05-14')).toEqual({ selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: false });
			expect(marks('2026-05-15')).toEqual({ selected: true, rangeStart: true, rangeEnd: false, rangeMiddle: false });
			expect(marks('2026-05-16')).toEqual({ selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: true });
			expect(marks('2026-05-18')).toEqual({ selected: true, rangeStart: false, rangeEnd: true, rangeMiddle: false });
			expect(marks('2026-05-19')).toEqual({ selected: false, rangeStart: false, rangeEnd: false, rangeMiddle: false });
		});

		it('has no days between while the range is open', () => {
			const selection = ranged(day('2026-05-15'), null);
			expect(brnCalendarDaySelection(dates, selection, day('2026-05-16')).rangeMiddle).toBe(false);
			expect(brnCalendarSelectionAnchor(selection)).toEqual(day('2026-05-15'));
		});
	});

	describe('multiple', () => {
		const selection = (value: string[], min = 0, max: number | null = null) =>
			({ mode: 'multiple', value: value.map(day), min, max }) as const;
		const pressed = (value: string[], date: string, min = 0, max: number | null = null) => {
			const next = brnCalendarSelect(limits, selection(value, min, max), day(date));
			if (next === null) return null;
			if (next.mode !== 'multiple') throw new Error('a multiple press keeps the multiple mode');
			return next.value.map(iso);
		};

		it('adds a day, removes a selected day and keeps the order of the presses', () => {
			expect(pressed([], '2026-05-20')).toEqual(['2026-05-20']);
			expect(pressed(['2026-05-25'], '2026-05-20')).toEqual(['2026-05-25', '2026-05-20']);
			expect(pressed(['2026-05-25', '2026-05-20'], '2026-05-25')).toEqual(['2026-05-20']);
		});

		it('replaces the days with the pressed day at the maximum and does not remove below the minimum', () => {
			expect(pressed(['2026-05-25'], '2026-05-20', 0, 1)).toEqual(['2026-05-20']);
			expect(pressed(['2026-05-25', '2026-05-26'], '2026-05-20', 2, 2)).toEqual(['2026-05-20']);
			expect(pressed(['2026-05-25'], '2026-05-20', 0, 2)).toEqual(['2026-05-25', '2026-05-20']);
			expect(pressed(['2026-05-25'], '2026-05-25', 1)).toBeNull();
			expect(pressed(['2026-05-25'], '2026-05-25', 0, 1)).toEqual([]);
		});

		it('marks every selected day and anchors the focus on the first one', () => {
			const two = selection(['2026-05-25', '2026-05-20']);
			expect(brnCalendarDaySelection(dates, two, day('2026-05-20')).selected).toBe(true);
			expect(brnCalendarDaySelection(dates, two, day('2026-05-21')).selected).toBe(false);
			expect(brnCalendarSelectionAnchor(two)).toEqual(day('2026-05-25'));
			expect(brnCalendarSelectionAnchor(selection([]))).toBeNull();
		});
	});

	describe('single', () => {
		it('clears a selected day unless a selection is required', () => {
			const picked = { mode: 'single', value: day('2026-05-20'), required: false } as const;
			expect(brnCalendarSelect(limits, picked, day('2026-05-20'))?.value).toBeNull();
			expect(brnCalendarSelect(limits, { ...picked, required: true }, day('2026-05-20'))).toBeNull();
			expect(brnCalendarSelect(limits, { ...picked, required: true }, day('2026-05-21'))?.value).toEqual(
				day('2026-05-21'),
			);
		});
	});

	describe('values', () => {
		it('compares by day, whatever the time of day, and never across shapes', () => {
			const noon = new Date('2026-05-15T12:00:00Z');
			expect(brnCalendarValuesMatch(sameDay, day('2026-05-15'), noon)).toBe(true);
			expect(brnCalendarValuesMatch(sameDay, day('2026-05-15'), day('2026-05-16'))).toBe(false);
			expect(brnCalendarValuesMatch(sameDay, null, null)).toBe(true);
			expect(brnCalendarValuesMatch(sameDay, null, noon)).toBe(false);
			expect(brnCalendarValuesMatch(sameDay, [noon], [day('2026-05-15')])).toBe(true);
			expect(brnCalendarValuesMatch(sameDay, [noon], [noon, noon])).toBe(false);
			expect(brnCalendarValuesMatch(sameDay, [noon], noon)).toBe(false);
			expect(brnCalendarValuesMatch(sameDay, { start: noon, end: null }, { start: day('2026-05-15'), end: null })).toBe(
				true,
			);
			expect(brnCalendarValuesMatch(sameDay, { start: noon, end: null }, { start: noon, end: noon })).toBe(false);
		});

		it('reads missing ends of a range as null, and keeps every other value as it is', () => {
			const start = day('2026-05-15');
			const range = { start, end: null };
			expect(brnCalendarValueFrom({ start: undefined, end: undefined })).toEqual({ start: null, end: null });
			expect(brnCalendarValueFrom({ start, end: undefined })).toEqual({ start, end: null });
			expect(brnCalendarValueFrom({ start })).toEqual({ start, end: null });
			expect(brnCalendarValueFrom({ end: start })).toEqual({ start: null, end: start });
			expect(brnCalendarValueFrom(undefined)).toBeNull();
			for (const value of [null, start, [start], range]) expect(brnCalendarValueFrom(value)).toBe(value);
		});

		it('takes null and a range without dates for the same value', () => {
			expect(brnCalendarValuesMatch(sameDay, null, { start: null, end: null })).toBe(true);
			expect(brnCalendarValuesMatch(sameDay, { start: null, end: null }, null)).toBe(true);
			expect(brnCalendarValuesMatch(sameDay, { start: day('2026-05-15'), end: null }, null)).toBe(false);
			expect(brnCalendarValuesMatch(sameDay, { start: null, end: null }, [])).toBe(false);
		});

		it('is filled by a date, a non-empty list or a range with an end set', () => {
			expect(brnCalendarValueFilled(null)).toBe(false);
			expect(brnCalendarValueFilled(day('2026-05-15'))).toBe(true);
			expect(brnCalendarValueFilled([])).toBe(false);
			expect(brnCalendarValueFilled([day('2026-05-15')])).toBe(true);
			expect(brnCalendarValueFilled({ start: null, end: null })).toBe(false);
			expect(brnCalendarValueFilled({ start: day('2026-05-15'), end: null })).toBe(true);
		});
	});
});
