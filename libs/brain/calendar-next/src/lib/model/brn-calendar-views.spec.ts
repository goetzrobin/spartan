import { describe, expect, it } from 'vitest';
import type { BrnCalendarContext, BrnCalendarState } from './brn-calendar-model';
import { brnCalendarPlace } from './brn-calendar-place';
import {
	type BrnCalendarMode,
	type BrnCalendarSelection,
	brnCalendarSelectionOf,
	type BrnCalendarValue,
} from './brn-calendar-selection';
import { BRN_CALENDAR_TABLE_STARTS, calendarContext, day } from './brn-calendar-table-fixture.test';
import { type BrnCalendarDayMarks, brnCalendarDayMarks, brnCalendarShownDay } from './brn-calendar-views';

const MAY = day('2026-05-01');

function marks(
	state: BrnCalendarState<Date>,
	date: string,
	overrides: Partial<BrnCalendarContext<Date>> = {},
	month: Date = MAY,
): BrnCalendarDayMarks {
	const context = calendarContext(overrides);
	return brnCalendarDayMarks(state, context, brnCalendarPlace(state, context), month, day(date));
}

const selection = (mode: BrnCalendarMode, value: BrnCalendarValue<Date>): BrnCalendarSelection<Date> =>
	brnCalendarSelectionOf(
		{ mode, required: false, min: 0, max: null, excludeDisabled: false, resetOnSelect: true },
		value,
	);

describe('calendar day marks', () => {
	describe('focused', () => {
		it('marks no day while focus has never been in the days', () => {
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-15')).toMatchObject({ tabStop: true, focused: false });
		});

		it('marks no day while focus rests outside the days', () => {
			expect(marks(BRN_CALENDAR_TABLE_STARTS.resting, '2026-05-15')).toMatchObject({ tabStop: true, focused: false });
		});

		it('marks the day that holds focus, and only that day', () => {
			expect(marks(BRN_CALENDAR_TABLE_STARTS.active, '2026-05-15')).toMatchObject({ tabStop: true, focused: true });
			expect(marks(BRN_CALENDAR_TABLE_STARTS.active, '2026-05-16')).toMatchObject({ tabStop: false, focused: false });
		});

		it('marks the target day while focus moves to it, not the day focus leaves', () => {
			expect(marks(BRN_CALENDAR_TABLE_STARTS.moving, '2026-05-15')).toMatchObject({ tabStop: true, focused: true });
			expect(marks(BRN_CALENDAR_TABLE_STARTS.moving, '2026-05-13')).toMatchObject({ tabStop: false, focused: false });
		});

		it('leaves the copy of the focused day in the grid of another month unmarked', () => {
			const state: BrnCalendarState<Date> = { kind: 'active', focused: day('2026-05-31'), month: MAY };
			expect(marks(state, '2026-05-31', { numberOfMonths: 2 }, day('2026-06-01'))).toMatchObject({
				outside: true,
				tabStop: false,
				focused: false,
			});
		});
	});

	describe('closed', () => {
		const fifteenth = (date: Date): boolean => date.getDate() === 15;

		it('closes and marks disabled a shown day that min or dateDisabled rejects', () => {
			const start = BRN_CALENDAR_TABLE_STARTS.pristine;
			expect(marks(start, '2026-05-15', { dateDisabled: fifteenth })).toMatchObject({ closed: true, disabled: true });
			expect(marks(start, '2026-05-09', { min: day('2026-05-10') })).toMatchObject({ closed: true, disabled: true });
			expect(marks(start, '2026-05-16', { dateDisabled: fifteenth })).toMatchObject({ closed: false, disabled: false });
		});

		it('closes a hidden day without marking it disabled, as the days refuse it', () => {
			const start = BRN_CALENDAR_TABLE_STARTS.pristine;
			const hiddenAndDisabled = { dateHidden: fifteenth, dateDisabled: fifteenth };
			expect(marks(start, '2026-05-15', hiddenAndDisabled)).toMatchObject({
				hidden: true,
				closed: true,
				disabled: false,
			});
			expect(marks(start, '2026-04-30', { showOutsideDays: false })).toMatchObject({
				hidden: true,
				closed: true,
				disabled: false,
			});
		});
	});

	describe('selectedSingle', () => {
		it('marks the selected day of the single mode', () => {
			const picked = { selection: selection('single', day('2026-05-20')) };
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-20', picked).selectedSingle).toBe(true);
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-21', picked).selectedSingle).toBe(false);
		});

		it('marks every selected day of the multiple mode', () => {
			const picked = { selection: selection('multiple', [day('2026-05-04'), day('2026-05-06')]) };
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-04', picked).selectedSingle).toBe(true);
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-06', picked).selectedSingle).toBe(true);
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-05', picked).selectedSingle).toBe(false);
		});

		it('marks neither end nor the middle of a range', () => {
			const picked = { selection: selection('range', { start: day('2026-05-10'), end: day('2026-05-12') }) };
			for (const date of ['2026-05-10', '2026-05-11', '2026-05-12']) {
				expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, date, picked).selectedSingle).toBe(false);
			}
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-10', picked)).toMatchObject({
				selected: true,
				rangeStart: true,
			});
		});

		it('does not mark the start of a range that has no end yet', () => {
			const picked = { selection: selection('range', { start: day('2026-05-10'), end: null }) };
			expect(marks(BRN_CALENDAR_TABLE_STARTS.pristine, '2026-05-10', picked)).toMatchObject({
				selected: true,
				rangeStart: true,
				selectedSingle: false,
			});
		});
	});
});

describe('the day a rendered day button stands for', () => {
	it('finds a day of the shown month', () => {
		expect(brnCalendarShownDay(calendarContext(), MAY, '2026-4-15')).toEqual(day('2026-05-15'));
	});

	it('finds an outside day of the grid, so that the model decides what a focus on it means', () => {
		expect(brnCalendarShownDay(calendarContext(), MAY, '2026-3-28')).toEqual(day('2026-04-28'));
	});

	it('finds no day for a key no grid of the shown months renders', () => {
		expect(brnCalendarShownDay(calendarContext(), MAY, '2026-7-13')).toBeNull();
	});
});
