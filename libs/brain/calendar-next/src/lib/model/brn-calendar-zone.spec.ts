import { describe, expect, it } from 'vitest';
import type { BrnCalendarState } from './brn-calendar-model';
import { BRN_CALENDAR_UTC_DATES, calendarContext, day, offsetDates } from './brn-calendar-table-fixture.test';
import { brnCalendarZoneChanged } from './brn-calendar-zone';

const west = offsetDates(-9);
const east = offsetDates(9);

function fields(state: BrnCalendarState<Date>, read: typeof west): Record<string, string> {
	const shown = (date: Date): string => `${read.getYear(date)}-${read.getMonth(date) + 1}-${read.getDate(date)}`;
	return Object.fromEntries(
		Object.entries(state)
			.filter((entry): entry is [string, Date] => entry[1] instanceof Date)
			.map(([key, value]) => [key, shown(value)]),
	);
}

describe('brnCalendarZoneChanged', () => {
	it('keeps every stored day of a month view when the zone moves west', () => {
		const state: BrnCalendarState<Date> = {
			kind: 'months-moving',
			focused: day('2026-05-15'),
			month: day('2026-05-01'),
			cursor: day('2026-06-01'),
			from: day('2026-05-01'),
		};
		const step = brnCalendarZoneChanged(state, BRN_CALENDAR_UTC_DATES, calendarContext({ dates: west }));
		expect(fields(step.state, west)).toEqual({
			focused: '2026-5-15',
			month: '2026-5-1',
			cursor: '2026-6-1',
			from: '2026-5-1',
		});
	});

	it('keeps the asked month and the day focus comes from when the zone moves west', () => {
		const state: BrnCalendarState<Date> = {
			kind: 'moving-asking',
			focused: day('2026-05-15'),
			month: day('2026-05-01'),
			asked: day('2026-06-20'),
			from: day('2026-05-13'),
		};
		const step = brnCalendarZoneChanged(state, BRN_CALENDAR_UTC_DATES, calendarContext({ dates: west }));
		expect(fields(step.state, west)).toEqual({
			focused: '2026-5-15',
			month: '2026-5-1',
			asked: '2026-6-20',
			from: '2026-5-13',
		});
	});

	it('keeps the stored days when the zone moves east, and announces the new instant of the focused day', () => {
		const state: BrnCalendarState<Date> = { kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') };
		const step = brnCalendarZoneChanged(state, BRN_CALENDAR_UTC_DATES, calendarContext({ dates: east }));
		expect(fields(step.state, east)).toEqual({ focused: '2026-5-15', month: '2026-5-1' });
		expect(step.commands).toEqual([{ type: 'emit-focused-change', date: new Date('2026-05-14T15:00:00Z') }]);
	});

	it('ignores a zone change before anything was placed', () => {
		const step = brnCalendarZoneChanged({ kind: 'pristine' }, BRN_CALENDAR_UTC_DATES, calendarContext({ dates: east }));
		expect(step).toEqual({ state: { kind: 'pristine' }, commands: [], result: 'ignored' });
	});
});
