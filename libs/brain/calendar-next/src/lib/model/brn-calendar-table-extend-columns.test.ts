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

const requiredOneDay = {
	selection: brnCalendarSelectionOf(
		{ mode: 'range', required: true, min: 0, max: null, excludeDisabled: false, resetOnSelect: false },
		{ start: day('2026-05-20'), end: day('2026-05-20') },
	),
};

const extending = (start: Date | null, end: Date | null, max: number | null = null, min = 0) => ({
	selection: brnCalendarSelectionOf(
		{ mode: 'range', required: false, min, max, excludeDisabled: false, resetOnSelect: false },
		{ start, end },
	),
});

export const BRN_CALENDAR_TABLE_EXTEND_COLUMNS = {
	'key-pressed/shift-arrow-rtl': { event: { ...shifted('ArrowLeft'), direction: 'rtl' }, context: {} },
	'key-pressed/shift-arrow-right': { event: shifted('ArrowRight'), context: {} },
	'key-pressed/shift-arrow-up': { event: shifted('ArrowUp'), context: {} },
	'key-pressed/shift-arrow-down': { event: shifted('ArrowDown'), context: {} },
	'key-pressed/shift-home': { event: shifted('Home'), context: {} },
	'key-pressed/enter-on-a-day-beyond': {
		event: {
			type: 'key-pressed',
			key: 'Enter',
			modifiers: [],
			direction: 'ltr',
			date: day('2026-06-02'),
			cause: 'key',
		},
		context: {},
	},
	'day-pressed/range-extending-none': { event: press, context: extending(null, null) },
	'day-pressed/range-extending': { event: press, context: extending(day('2026-05-15'), day('2026-05-25')) },
	'day-pressed/range-extending-over-max': {
		event: press,
		context: extending(day('2026-05-15'), day('2026-05-16'), 3),
	},
	'day-pressed/range-extending-before': { event: press, context: extending(day('2026-05-25'), day('2026-05-28')) },
	'day-pressed/range-extending-on-start': { event: press, context: extending(day('2026-05-20'), day('2026-05-28')) },
	'day-pressed/range-extending-on-end': { event: press, context: extending(day('2026-05-12'), day('2026-05-20')) },
	'day-pressed/range-extending-on-start-with-min': {
		event: press,
		context: extending(day('2026-05-20'), day('2026-05-28'), null, 1),
	},
	'day-pressed/range-extending-one-day-required': { event: press, context: requiredOneDay },
	'month-picked/focusing-a-day': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: { monthPickFocus: 'day' },
	},
	'year-picked/focusing-a-day': {
		event: { type: 'year-picked', year: 2027, position: 0 },
		context: { monthPickFocus: 'day' },
	},
	'month-picked/focusing-a-day-month-held': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: { monthPickFocus: 'day', month: day('2026-05-01') },
	},
} satisfies Record<string, CalendarColumnCase>;

export type CalendarExtendColumn = keyof typeof BRN_CALENDAR_TABLE_EXTEND_COLUMNS;
