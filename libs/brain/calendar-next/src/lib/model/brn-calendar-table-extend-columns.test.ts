import { brnCalendarSelectionOf } from './brn-calendar-selection';
import { day } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

const shifted = (key: string) =>
	({
		type: 'key-pressed',
		key,
		modifiers: ['Shift'],
		direction: 'ltr',
		date: day('2026-05-15'),
		cause: 'key',
	}) as const;

const press = { type: 'day-pressed', date: day('2026-05-20'), cause: 'click' } as const;

const extending = (start: Date | null, end: Date | null, max: number | null = null) => ({
	selection: brnCalendarSelectionOf(
		{ mode: 'range', required: false, min: 0, max, excludeDisabled: false, resetOnSelect: false },
		{ start, end },
	),
});

export const BRN_CALENDAR_TABLE_EXTEND_COLUMNS = {
	'key-pressed/shift-arrow-rtl': { event: { ...shifted('ArrowLeft'), direction: 'rtl' }, context: {} },
	'key-pressed/shift-arrow-right': { event: shifted('ArrowRight'), context: {} },
	'key-pressed/shift-arrow-up': { event: shifted('ArrowUp'), context: {} },
	'key-pressed/shift-arrow-down': { event: shifted('ArrowDown'), context: {} },
	'key-pressed/shift-home': { event: shifted('Home'), context: {} },
	'day-pressed/range-extending-none': { event: press, context: extending(null, null) },
	'day-pressed/range-extending': { event: press, context: extending(day('2026-05-15'), day('2026-05-25')) },
	'day-pressed/range-extending-over-max': {
		event: press,
		context: extending(day('2026-05-15'), day('2026-05-16'), 3),
	},
} satisfies Record<string, CalendarColumnCase>;

export type CalendarExtendColumn = keyof typeof BRN_CALENDAR_TABLE_EXTEND_COLUMNS;
