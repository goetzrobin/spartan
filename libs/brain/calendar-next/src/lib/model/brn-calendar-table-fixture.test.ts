import type { BrnCalendarDates } from './brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarEvent, BrnCalendarState } from './brn-calendar-model';
import { type BrnCalendarSelection, brnCalendarSelectionOf } from './brn-calendar-selection';
import { nextBrnCalendarState } from './brn-calendar-steps';

export function day(iso: string): Date {
	return new Date(`${iso}T00:00:00Z`);
}

export function iso(date: Date): string {
	return date.toISOString().slice(0, 10);
}

function utc(year: number, month: number, date: number): Date {
	return new Date(Date.UTC(year, month, date));
}

export const BRN_CALENDAR_UTC_DATES: BrnCalendarDates<Date> = {
	add: (date, { days = 0, months = 0, years = 0 }) =>
		utc(date.getUTCFullYear() + years, date.getUTCMonth() + months, date.getUTCDate() + days),
	subtract: (date, { days = 0, months = 0, years = 0 }) =>
		utc(date.getUTCFullYear() - years, date.getUTCMonth() - months, date.getUTCDate() - days),
	set: (date, values) =>
		utc(values.year ?? date.getUTCFullYear(), values.month ?? date.getUTCMonth(), values.day ?? date.getUTCDate()),
	compare: (a, b) => a.getTime() - b.getTime(),
	getYear: (date) => date.getUTCFullYear(),
	getMonth: (date) => date.getUTCMonth(),
	getDate: (date) => date.getUTCDate(),
	getDay: (date) => date.getUTCDay(),
	startOfMonth: (date) => utc(date.getUTCFullYear(), date.getUTCMonth(), 1),
	endOfMonth: (date) => utc(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
	startOfDay: (date) => utc(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
};

export function isWeekend(date: Date): boolean {
	return date.getUTCDay() === 0 || date.getUTCDay() === 6;
}

export const BRN_CALENDAR_TABLE_CONTEXT: BrnCalendarContext<Date> = {
	dates: BRN_CALENDAR_UTC_DATES,
	today: day('2026-05-15'),
	defaultFocused: null,
	min: null,
	max: null,
	isDateDisabled: () => false,
	weekStartsOn: 0,
	numberOfMonths: 1,
	disabled: false,
	readOnly: false,
	preserveTime: false,
	selection: { mode: 'single', value: null, required: false },
};

export function calendarContext(overrides: Partial<BrnCalendarContext<Date>> = {}): BrnCalendarContext<Date> {
	return { ...BRN_CALENDAR_TABLE_CONTEXT, ...overrides };
}

export const BRN_CALENDAR_TABLE_STARTS = {
	pristine: { kind: 'pristine' },
	resting: { kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') },
	active: { kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') },
	moving: { kind: 'moving', focused: day('2026-05-15'), month: day('2026-05-01'), from: day('2026-05-13') },
	months: { kind: 'months', focused: day('2026-05-15'), month: day('2026-05-01'), cursor: day('2026-05-01') },
	years: { kind: 'years', focused: day('2026-05-15'), month: day('2026-05-01'), cursor: day('2026-05-01') },
	'months-moving': {
		kind: 'months-moving',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		cursor: day('2026-06-01'),
		from: day('2026-05-01'),
	},
	'years-moving': {
		kind: 'years-moving',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		cursor: day('2027-05-01'),
		from: day('2026-05-01'),
	},
} satisfies Record<string, BrnCalendarState<Date>>;

export type CalendarRow = keyof typeof BRN_CALENDAR_TABLE_STARTS;

interface Column {
	readonly event: BrnCalendarEvent<Date, string>;
	readonly context: Partial<BrnCalendarContext<Date>>;
}

function key(
	name: string,
	modifiers: Column['event'] extends infer E ? (E extends { modifiers: infer M } ? M : never) : never = [],
) {
	return {
		type: 'key-pressed',
		key: name,
		modifiers,
		direction: 'ltr',
		date: day('2026-05-15'),
		cause: 'key',
	} as const;
}

function cellKey(name: string) {
	return {
		type: 'cell-key-pressed',
		key: name,
		modifiers: [],
		direction: 'ltr',
		cell: day('2026-05-01'),
		cause: 'key',
	} as const;
}

const press = { type: 'day-pressed', date: day('2026-05-20'), cause: 'click' } as const;
const picked = { mode: 'single', value: day('2026-05-20'), required: false } as const;

function many(value: readonly Date[]): Extract<BrnCalendarSelection<Date>, { mode: 'multiple' }> {
	return { mode: 'multiple', value, min: 0, max: null };
}

function range(start: Date | null, end: Date | null): BrnCalendarSelection<Date> {
	return brnCalendarSelectionOf({ mode: 'range', required: false, min: 0, max: null }, { start, end });
}

export const BRN_CALENDAR_TABLE_COLUMNS = {
	'day-focused': { event: { type: 'day-focused', date: day('2026-05-20') }, context: {} },
	'day-focused/same': { event: { type: 'day-focused', date: day('2026-05-15') }, context: {} },
	'day-focused/stale-target': { event: { type: 'day-focused', date: day('2026-05-14') }, context: {} },
	'day-focused/other-month': { event: { type: 'day-focused', date: day('2026-06-02') }, context: {} },
	'days-blurred': { event: { type: 'days-blurred' }, context: {} },
	'key-pressed': { event: key('ArrowRight'), context: {} },
	'key-pressed/from-the-day-focus-leaves': { event: { ...key('ArrowRight'), date: day('2026-05-13') }, context: {} },
	'key-pressed/back-to-the-day-focus-leaves': {
		event: { ...key('ArrowLeft'), date: day('2026-05-13') },
		context: { isDateDisabled: (date) => iso(date) === '2026-05-14' },
	},
	'key-pressed/enter-from-the-day-focus-leaves': { event: { ...key('Enter'), date: day('2026-05-13') }, context: {} },
	'key-pressed/rtl': { event: { ...key('ArrowRight'), direction: 'rtl' }, context: {} },
	'key-pressed/left': { event: key('ArrowLeft'), context: {} },
	'key-pressed/up': { event: key('ArrowUp'), context: {} },
	'key-pressed/down': { event: key('ArrowDown'), context: {} },
	'key-pressed/home': { event: key('Home'), context: {} },
	'key-pressed/end': { event: key('End'), context: {} },
	'key-pressed/page-up': { event: key('PageUp'), context: {} },
	'key-pressed/page-down': { event: key('PageDown'), context: {} },
	'key-pressed/shift-page-up': { event: key('PageUp', ['Shift']), context: {} },
	'key-pressed/shift-page-down': { event: key('PageDown', ['Shift']), context: {} },
	'key-pressed/alt': { event: key('ArrowLeft', ['Alt']), context: {} },
	'key-pressed/shift-arrow': { event: key('ArrowLeft', ['Shift']), context: {} },
	'key-pressed/other': { event: key('a'), context: {} },
	'key-pressed/skips-disabled': { event: key('ArrowRight'), context: { isDateDisabled: isWeekend } },
	'key-pressed/blocked': { event: key('ArrowRight'), context: { max: day('2026-05-15') } },
	'key-pressed/disabled': { event: key('ArrowRight'), context: { disabled: true } },
	'key-pressed/enter': { event: key('Enter'), context: {} },
	'key-pressed/space': { event: key(' '), context: {} },
	'key-pressed/enter-read-only': { event: key('Enter'), context: { readOnly: true } },
	'key-pressed/enter-disabled-day': { event: key('Enter'), context: { min: day('2026-05-16') } },
	'day-pressed': { event: press, context: {} },
	'day-pressed/outside': { event: { ...press, date: day('2026-06-02') }, context: {} },
	'day-pressed/disabled-day': { event: press, context: { max: day('2026-05-19') } },
	'day-pressed/disabled': { event: press, context: { disabled: true } },
	'day-pressed/read-only': { event: press, context: { readOnly: true } },
	'day-pressed/selected': { event: press, context: { selection: picked } },
	'day-pressed/required': { event: press, context: { selection: { ...picked, required: true } } },
	'day-pressed/multiple': { event: press, context: { selection: many([day('2026-05-15')]) } },
	'day-pressed/multiple-remove': {
		event: press,
		context: { selection: many([day('2026-05-15'), day('2026-05-20')]) },
	},
	'day-pressed/multiple-max': { event: press, context: { selection: { ...many([day('2026-05-15')]), max: 1 } } },
	'day-pressed/multiple-min': { event: press, context: { selection: { ...many([day('2026-05-20')]), min: 1 } } },
	'day-pressed/range-start': { event: press, context: { selection: range(null, null) } },
	'day-pressed/range-end': { event: press, context: { selection: range(day('2026-05-15'), null) } },
	'day-pressed/range-before': { event: press, context: { selection: range(day('2026-05-25'), null) } },
	'day-pressed/range-same': { event: press, context: { selection: range(day('2026-05-20'), null) } },
	'day-pressed/range-restart': {
		event: press,
		context: { selection: range(day('2026-05-15'), day('2026-05-25')) },
	},
	'day-pressed/range-lone-end': { event: press, context: { selection: range(null, day('2026-05-25')) } },
	'previous-month-pressed': { event: { type: 'previous-month-pressed' }, context: {} },
	'previous-month-pressed/blocked': { event: { type: 'previous-month-pressed' }, context: { min: day('2026-05-01') } },
	'previous-month-pressed/disabled': { event: { type: 'previous-month-pressed' }, context: { disabled: true } },
	'next-month-pressed': { event: { type: 'next-month-pressed' }, context: {} },
	'next-month-pressed/cut': { event: { type: 'next-month-pressed' }, context: { max: day('2026-06-10') } },
	'next-month-pressed/blocked': { event: { type: 'next-month-pressed' }, context: { max: day('2026-05-31') } },
	'month-picked': { event: { type: 'month-picked', month: 7, position: 0 }, context: {} },
	'month-picked/second': { event: { type: 'month-picked', month: 7, position: 1 }, context: { numberOfMonths: 2 } },
	'month-picked/rejected': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: { max: day('2026-06-30') },
	},
	'year-picked': { event: { type: 'year-picked', year: 2027, position: 0 }, context: {} },
	'year-picked/rejected': {
		event: { type: 'year-picked', year: 2027, position: 0 },
		context: { max: day('2026-06-30') },
	},
	'view-opened': { event: { type: 'view-opened', view: 'months' }, context: {} },
	'view-opened/years': { event: { type: 'view-opened', view: 'years' }, context: {} },
	'view-opened/cursor-out-of-range': {
		event: { type: 'view-opened', view: 'months' },
		context: { min: day('2026-07-10') },
	},
	'view-opened/disabled': { event: { type: 'view-opened', view: 'years' }, context: { disabled: true } },
	'view-closed': { event: { type: 'view-closed' }, context: {} },
	'month-cell-pressed': { event: { type: 'month-cell-pressed', month: day('2026-08-01') }, context: {} },
	'month-cell-pressed/cut': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: { max: day('2026-08-10') },
	},
	'month-cell-pressed/rejected': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: { max: day('2026-06-30') },
	},
	'month-cell-pressed/second': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: { numberOfMonths: 2 },
	},
	'year-cell-pressed': { event: { type: 'year-cell-pressed', year: day('2029-01-01') }, context: {} },
	'year-cell-pressed/cut': {
		event: { type: 'year-cell-pressed', year: day('2029-01-01') },
		context: { max: day('2029-03-10') },
	},
	'year-cell-pressed/rejected': {
		event: { type: 'year-cell-pressed', year: day('2029-01-01') },
		context: { max: day('2028-12-31') },
	},
	'cell-focused': { event: { type: 'cell-focused', cell: day('2026-05-01') }, context: {} },
	'cell-focused/another-cell': { event: { type: 'cell-focused', cell: day('2026-08-01') }, context: {} },
	'cell-focused/next-month': { event: { type: 'cell-focused', cell: day('2026-06-01') }, context: {} },
	'cell-focused/next-year': { event: { type: 'cell-focused', cell: day('2027-01-01') }, context: {} },
	'cell-key-pressed': { event: cellKey('ArrowRight'), context: {} },
	'cell-key-pressed/from-another-cell': {
		event: { ...cellKey('ArrowRight'), cell: day('2028-08-01') },
		context: {},
	},
	'cell-key-pressed/from-the-next-month': { event: { ...cellKey('ArrowRight'), cell: day('2026-06-01') }, context: {} },
	'cell-key-pressed/from-the-next-year': { event: { ...cellKey('ArrowRight'), cell: day('2027-01-01') }, context: {} },
	'cell-key-pressed/rtl': { event: { ...cellKey('ArrowRight'), direction: 'rtl' }, context: {} },
	'cell-key-pressed/left': { event: cellKey('ArrowLeft'), context: {} },
	'cell-key-pressed/up': { event: cellKey('ArrowUp'), context: {} },
	'cell-key-pressed/down': { event: cellKey('ArrowDown'), context: {} },
	'cell-key-pressed/home': { event: cellKey('Home'), context: {} },
	'cell-key-pressed/end': { event: cellKey('End'), context: {} },
	'cell-key-pressed/page-up': { event: cellKey('PageUp'), context: {} },
	'cell-key-pressed/page-down': { event: cellKey('PageDown'), context: {} },
	'cell-key-pressed/blocked': { event: cellKey('ArrowRight'), context: { max: day('2026-05-31') } },
	'cell-key-pressed/alt': { event: { ...cellKey('ArrowRight'), modifiers: ['Alt'] }, context: {} },
	'cell-key-pressed/other': { event: cellKey('a'), context: {} },
	'cell-key-pressed/disabled': { event: cellKey('ArrowRight'), context: { disabled: true } },
} satisfies Record<string, Column>;

export type CalendarColumn = keyof typeof BRN_CALENDAR_TABLE_COLUMNS;

export function calendarRowOf(state: BrnCalendarState<Date>): string {
	switch (state.kind) {
		case 'pristine': {
			return 'pristine';
		}
		case 'resting':
		case 'active': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)}`;
		}
		case 'moving': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} from ${iso(state.from)}`;
		}
		case 'months':
		case 'years': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} at ${iso(state.cursor)}`;
		}
		case 'months-moving':
		case 'years-moving': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} at ${iso(state.cursor)} from ${iso(state.from)}`;
		}
	}
}

export function calendarOutcomeOf(row: CalendarRow, column: CalendarColumn): string {
	const { event, context }: Column = BRN_CALENDAR_TABLE_COLUMNS[column];
	const step = nextBrnCalendarState<Date, string>(BRN_CALENDAR_TABLE_STARTS[row], event, calendarContext(context));
	const commands = JSON.stringify(step.commands, (_, value: unknown) =>
		typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(0, 10) : value,
	);
	return [calendarRowOf(step.state), step.result, commands].join(' | ');
}
