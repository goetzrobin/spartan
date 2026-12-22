import { describe, expect, it } from 'vitest';
import type { BrnCalendarEvent, BrnCalendarState } from './brn-calendar-model';
import { nextBrnCalendarState } from './brn-calendar-steps';
import { BRN_CALENDAR_TABLE_STARTS, calendarContext, calendarRowOf, day } from './brn-calendar-table-fixture.test';

function key(name: string, cell: string): BrnCalendarEvent<Date, string> {
	return {
		type: 'cell-key-pressed',
		repeat: false,
		key: name,
		modifiers: [],
		direction: 'ltr',
		cell: day(cell),
		cause: 'key',
	};
}

function after(start: BrnCalendarState<Date>, events: readonly BrnCalendarEvent<Date, string>[]): string {
	return calendarRowOf(
		events.reduce((state, event) => nextBrnCalendarState(state, event, calendarContext()).state, start),
	);
}

describe('calendar view keys', () => {
	it('moves from the cursor when a second key comes from the cell focus is leaving', () => {
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.months, [key('ArrowRight', '2026-05-01'), key('ArrowRight', '2026-05-01')]),
		).toBe('months-moving 2026-05-15 in 2026-05-01 at 2026-07-01 from 2026-05-01');
	});

	it('moves from the cell of the key once focus has arrived on the cursor', () => {
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.months, [key('ArrowRight', '2026-05-01'), key('ArrowRight', '2026-06-01')]),
		).toBe('months-moving 2026-05-15 in 2026-05-01 at 2026-07-01 from 2026-06-01');
	});

	it('forgets the cell focus left when a key brings the cursor back to it', () => {
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.months, [key('ArrowRight', '2026-05-01'), key('ArrowLeft', '2026-05-01')]),
		).toBe('months 2026-05-15 in 2026-05-01 at 2026-05-01');
	});

	it('settles on the cursor when focus arrives there, so a later key from the cell it left starts from that cell', () => {
		const focused: BrnCalendarEvent<Date, string> = { type: 'cell-focused', cell: day('2026-06-01') };
		expect(after(BRN_CALENDAR_TABLE_STARTS.months, [key('ArrowRight', '2026-05-01'), focused])).toBe(
			'months 2026-05-15 in 2026-05-01 at 2026-06-01',
		);
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.months, [
				key('ArrowRight', '2026-05-01'),
				focused,
				{ type: 'cell-focused', cell: day('2026-05-01') },
				key('ArrowRight', '2026-05-01'),
			]),
		).toBe('months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01');
	});

	it('ignores focus on another cell while focus is still on its way to the cursor', () => {
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.months, [
				key('ArrowRight', '2026-05-01'),
				{ type: 'cell-focused', cell: day('2026-05-01') },
			]),
		).toBe('months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01');
	});

	it('compares years, not months, for the cell focus is leaving in the years view', () => {
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.years, [key('ArrowRight', '2026-05-01'), key('ArrowRight', '2026-01-01')]),
		).toBe('years-moving 2026-05-15 in 2026-05-01 at 2028-05-01 from 2026-01-01');
	});

	it('forgets the cell focus left when the previous or next button moves the page', () => {
		expect(
			after(BRN_CALENDAR_TABLE_STARTS.months, [key('ArrowRight', '2026-05-01'), { type: 'next-month-pressed' }]),
		).toBe('months 2026-05-15 in 2026-05-01 at 2027-06-01');
	});
});
