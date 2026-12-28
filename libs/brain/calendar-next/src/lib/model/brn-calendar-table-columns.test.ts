import type { BrnCalendarRangeRules } from './brn-calendar-range';
import { type BrnCalendarSelection, brnCalendarSelectionOf } from './brn-calendar-selection';
import { nextBrnCalendarState } from './brn-calendar-steps';
import { BRN_CALENDAR_TABLE_EXTEND_COLUMNS, type CalendarExtendColumn } from './brn-calendar-table-extend-columns.test';
import {
	BRN_CALENDAR_TABLE_STARTS,
	BRN_CALENDAR_UTC_DATES,
	calendarContext,
	type CalendarRow,
	calendarRowOf,
	day,
	iso,
	isWeekend,
	offsetDates,
} from './brn-calendar-table-fixture.test';
import { BRN_CALENDAR_TABLE_HELD_COLUMNS } from './brn-calendar-table-held-columns.test';
import { BRN_CALENDAR_TABLE_MISSED_COLUMNS } from './brn-calendar-table-missed-columns.test';
import { BRN_CALENDAR_TABLE_REACH_COLUMNS, type CalendarReachColumn } from './brn-calendar-table-reach-columns.test';
import {
	BRN_CALENDAR_TABLE_SETTLED_COLUMNS,
	type CalendarSettledColumn,
} from './brn-calendar-table-settled-columns.test';
import {
	BRN_CALENDAR_TABLE_VIEW_COLUMNS,
	type CalendarColumnCase as Column,
} from './brn-calendar-table-view-columns.test';

function key(
	name: string,
	modifiers: Column['event'] extends infer E ? (E extends { modifiers: infer M } ? M : never) : never = [],
) {
	return {
		type: 'key-pressed',
		repeat: false,
		key: name,
		modifiers,
		direction: 'ltr',
		date: day('2026-05-15'),
		cause: 'key',
	} as const;
}

const press = { type: 'day-pressed', date: day('2026-05-20'), cause: 'click' } as const;
const picked = { mode: 'single', value: day('2026-05-20'), required: false } as const;

function many(value: readonly Date[]): Extract<BrnCalendarSelection<Date>, { mode: 'multiple' }> {
	return { mode: 'multiple', value, min: 0, max: null };
}

function range(
	start: Date | null,
	end: Date | null,
	rules: Partial<BrnCalendarRangeRules> = {},
): BrnCalendarSelection<Date> {
	return brnCalendarSelectionOf(
		{ mode: 'range', required: false, min: 0, max: null, excludeDisabled: false, resetOnSelect: true, ...rules },
		{ start, end },
	);
}

const closedOn = (closed: string) => (date: Date) => iso(date) === closed;

export const BRN_CALENDAR_TABLE_COLUMNS = {
	'day-focus-missed': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'on-day', date: day('2026-05-13') } },
		context: {},
	},
	'day-focus-missed/another-day': {
		event: { type: 'day-focus-missed', date: day('2026-05-20'), focus: { kind: 'on-day', date: day('2026-05-13') } },
		context: {},
	},
	'day-focus-missed/month-held': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'on-day', date: day('2026-05-13') } },
		context: { month: day('2026-05-01') },
	},
	'day-focused': { event: { type: 'day-focused', date: day('2026-05-20') }, context: {} },
	'day-focused/same': { event: { type: 'day-focused', date: day('2026-05-15') }, context: {} },
	'day-focused/stale-target': { event: { type: 'day-focused', date: day('2026-05-14') }, context: {} },
	'day-focused/other-month': { event: { type: 'day-focused', date: day('2026-06-02') }, context: {} },
	'day-focused/month-held': {
		event: { type: 'day-focused', date: day('2026-05-20') },
		context: { month: day('2026-05-01') },
	},
	'day-focused/month-elsewhere': {
		event: { type: 'day-focused', date: day('2026-08-20') },
		context: { month: day('2026-08-01') },
	},
	'day-focused/navigation-disabled': {
		event: { type: 'day-focused', date: day('2026-06-02') },
		context: { disableNavigation: true },
	},
	'days-blurred': { event: { type: 'days-blurred' }, context: {} },
	'days-blurred/month-elsewhere': { event: { type: 'days-blurred' }, context: { month: day('2026-08-10') } },
	'month-input': { event: { type: 'month-input' }, context: {} },
	'month-input/elsewhere': { event: { type: 'month-input' }, context: { month: day('2026-08-10') } },
	'month-input/to-the-selected-day': {
		event: { type: 'month-input' },
		context: { month: day('2026-08-10'), selection: { mode: 'single', value: day('2026-08-20'), required: false } },
	},
	'month-input/before-min': {
		event: { type: 'month-input' },
		context: { month: day('2026-03-10'), min: day('2026-04-20') },
	},
	'time-zone-input': {
		event: { type: 'time-zone-input', previous: BRN_CALENDAR_UTC_DATES },
		context: { timeZone: 'Etc/GMT+9', dates: offsetDates(-9) },
	},
	'key-pressed': { event: key('ArrowRight'), context: {} },
	'key-pressed/from-the-day-focus-leaves': { event: { ...key('ArrowRight'), date: day('2026-05-13') }, context: {} },
	'key-pressed/back-to-the-day-focus-leaves': {
		event: { ...key('ArrowLeft'), date: day('2026-05-13') },
		context: { dateDisabled: (date) => iso(date) === '2026-05-14' },
	},
	'key-pressed/enter-from-the-day-focus-leaves': { event: { ...key('Enter'), date: day('2026-05-13') }, context: {} },
	'key-pressed/month-held-from-the-day-focus-leaves': {
		event: { ...key('ArrowRight'), date: day('2026-05-13') },
		context: { month: day('2026-05-01') },
	},
	'key-pressed/month-elsewhere': {
		event: { ...key('ArrowRight'), date: day('2026-08-31') },
		context: { month: day('2026-08-01') },
	},
	'key-pressed/rtl': { event: { ...key('ArrowRight'), direction: 'rtl' }, context: {} },
	'key-pressed/left': { event: key('ArrowLeft'), context: {} },
	'key-pressed/up': { event: key('ArrowUp'), context: {} },
	'key-pressed/down': { event: key('ArrowDown'), context: {} },
	'key-pressed/home': { event: key('Home'), context: {} },
	'key-pressed/home-month': { event: key('Home'), context: { homeEndScope: 'month' } },
	'key-pressed/end': { event: key('End'), context: {} },
	'key-pressed/end-month': { event: key('End'), context: { homeEndScope: 'month' } },
	'key-pressed/page-up': { event: key('PageUp'), context: {} },
	'key-pressed/page-down': { event: key('PageDown'), context: {} },
	'key-pressed/shift-page-up': { event: key('PageUp', ['Shift']), context: {} },
	'key-pressed/shift-page-down': { event: key('PageDown', ['Shift']), context: {} },
	'key-pressed/alt': { event: key('ArrowLeft', ['Alt']), context: {} },
	'key-pressed/shift-arrow': { event: key('ArrowLeft', ['Shift']), context: {} },
	'key-pressed/other': { event: key('a'), context: {} },
	'key-pressed/skips-disabled': { event: key('ArrowRight'), context: { dateDisabled: isWeekend } },
	'key-pressed/blocked': { event: key('ArrowRight'), context: { max: day('2026-05-15') } },
	'key-pressed/disabled': { event: key('ArrowRight'), context: { disabled: true } },
	'key-pressed/enter': { event: key('Enter'), context: {} },
	'key-pressed/space': { event: key(' '), context: {} },
	'key-pressed/enter-read-only': { event: key('Enter'), context: { readOnly: true } },
	'key-pressed/enter-disabled-day': { event: key('Enter'), context: { min: day('2026-05-16') } },
	'key-pressed/navigation-disabled': { event: key('ArrowRight'), context: { disableNavigation: true } },
	'key-pressed/navigation-disabled-leaving': { event: key('PageDown'), context: { disableNavigation: true } },
	'key-pressed/navigation-disabled-enter-outside': {
		event: { ...key('Enter'), date: day('2026-06-02') },
		context: { disableNavigation: true },
	},
	'day-pressed': { event: press, context: {} },
	'day-pressed/navigation-disabled-outside': {
		event: { ...press, date: day('2026-06-02') },
		context: { disableNavigation: true },
	},
	'day-pressed/month-held': { event: { ...press, date: day('2026-06-02') }, context: { month: day('2026-05-01') } },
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
	'day-pressed/multiple-under-max': { event: press, context: { selection: { ...many([day('2026-05-15')]), max: 2 } } },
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
	'day-pressed/range-one-day': {
		event: press,
		context: { selection: range(day('2026-05-20'), day('2026-05-20')) },
	},
	'day-pressed/range-one-day-required': {
		event: press,
		context: { selection: range(day('2026-05-20'), day('2026-05-20'), { required: true }) },
	},
	'day-pressed/range-same-with-min': {
		event: press,
		context: { selection: range(day('2026-05-20'), null, { min: 1 }) },
	},
	'day-pressed/range-same-with-min-required': {
		event: press,
		context: { selection: range(day('2026-05-20'), null, { min: 1, required: true }) },
	},
	'day-pressed/range-at-max': { event: press, context: { selection: range(day('2026-05-15'), null, { max: 5 }) } },
	'day-pressed/range-over-max': { event: press, context: { selection: range(day('2026-05-15'), null, { max: 4 }) } },
	'day-pressed/range-at-min': { event: press, context: { selection: range(day('2026-05-15'), null, { min: 5 }) } },
	'day-pressed/range-under-min': { event: press, context: { selection: range(day('2026-05-15'), null, { min: 6 }) } },
	'day-pressed/range-before-under-min': {
		event: press,
		context: { selection: range(day('2026-05-22'), null, { min: 3 }) },
	},
	'day-pressed/range-across-disabled': {
		event: press,
		context: { selection: range(day('2026-05-15'), null), dateDisabled: closedOn('2026-05-17') },
	},
	'day-pressed/range-excluding-disabled': {
		event: press,
		context: {
			selection: range(day('2026-05-15'), null, { excludeDisabled: true }),
			dateDisabled: closedOn('2026-05-17'),
		},
	},
	'day-pressed/range-excluding-none-disabled': {
		event: press,
		context: {
			selection: range(day('2026-05-15'), null, { excludeDisabled: true }),
			dateDisabled: closedOn('2026-05-21'),
		},
	},
	'previous-month-pressed': { event: { type: 'previous-month-pressed' }, context: {} },
	'previous-month-pressed/blocked': { event: { type: 'previous-month-pressed' }, context: { min: day('2026-05-01') } },
	'previous-month-pressed/min-in-the-first-month': {
		event: { type: 'previous-month-pressed' },
		context: { numberOfMonths: 2, min: day('2026-05-10') },
	},
	'previous-month-pressed/disabled': { event: { type: 'previous-month-pressed' }, context: { disabled: true } },
	'previous-month-pressed/navigation-disabled': {
		event: { type: 'previous-month-pressed' },
		context: { disableNavigation: true },
	},
	'previous-month-pressed/paged': {
		event: { type: 'previous-month-pressed' },
		context: { numberOfMonths: 3, pagedNavigation: true },
	},
	'previous-month-pressed/paged-to-min': {
		event: { type: 'previous-month-pressed' },
		context: { numberOfMonths: 3, pagedNavigation: true, min: day('2026-04-10') },
	},
	'next-month-pressed': { event: { type: 'next-month-pressed' }, context: {} },
	'next-month-pressed/navigation-disabled': {
		event: { type: 'next-month-pressed' },
		context: { disableNavigation: true },
	},
	'next-month-pressed/paged': {
		event: { type: 'next-month-pressed' },
		context: { numberOfMonths: 3, pagedNavigation: true },
	},
	'next-month-pressed/paged-max-in-the-shown-months': {
		event: { type: 'next-month-pressed' },
		context: { numberOfMonths: 3, pagedNavigation: true, max: day('2026-06-20') },
	},
	'next-month-pressed/month-held': { event: { type: 'next-month-pressed' }, context: { month: day('2026-05-01') } },
	'next-month-pressed/month-elsewhere': {
		event: { type: 'next-month-pressed' },
		context: { month: day('2026-08-01') },
	},
	'next-month-pressed/cut': { event: { type: 'next-month-pressed' }, context: { max: day('2026-06-10') } },
	'next-month-pressed/max-in-the-shown-months': {
		event: { type: 'next-month-pressed' },
		context: { numberOfMonths: 3, max: day('2026-07-20') },
	},
	'next-month-pressed/max-after-the-shown-months': {
		event: { type: 'next-month-pressed' },
		context: { numberOfMonths: 3, max: day('2026-08-01') },
	},
	'next-month-pressed/blocked': { event: { type: 'next-month-pressed' }, context: { max: day('2026-05-31') } },
	'month-picked': { event: { type: 'month-picked', month: 7, position: 0 }, context: {} },
	'month-picked/second': { event: { type: 'month-picked', month: 7, position: 1 }, context: { numberOfMonths: 2 } },
	'month-picked/after-max': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: { max: day('2026-06-30') },
	},
	'month-picked/before-min': {
		event: { type: 'month-picked', month: 0, position: 0 },
		context: { min: day('2026-03-10') },
	},
	'month-picked/second-before-min': {
		event: { type: 'month-picked', month: 4, position: 1 },
		context: { numberOfMonths: 2, min: day('2026-05-01') },
	},
	'month-picked/rejected': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: { dateDisabled: (date) => date.getUTCMonth() === 7 },
	},
	'month-picked/navigation-disabled': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: { disableNavigation: true },
	},
	'year-picked': { event: { type: 'year-picked', year: 2027, position: 0 }, context: {} },
	'year-picked/after-max': {
		event: { type: 'year-picked', year: 2027, position: 0 },
		context: { max: day('2027-02-10') },
	},
	'year-picked/before-min': {
		event: { type: 'year-picked', year: 2025, position: 0 },
		context: { min: day('2025-07-20') },
	},
	'year-picked/rejected': {
		event: { type: 'year-picked', year: 2027, position: 0 },
		context: { dateDisabled: (date) => date.getUTCFullYear() === 2027 },
	},
	'year-picked/navigation-disabled': {
		event: { type: 'year-picked', year: 2027, position: 0 },
		context: { disableNavigation: true },
	},
	...BRN_CALENDAR_TABLE_HELD_COLUMNS,
	...BRN_CALENDAR_TABLE_VIEW_COLUMNS,
	...BRN_CALENDAR_TABLE_MISSED_COLUMNS,
	...BRN_CALENDAR_TABLE_REACH_COLUMNS,
	...BRN_CALENDAR_TABLE_EXTEND_COLUMNS,
	...BRN_CALENDAR_TABLE_SETTLED_COLUMNS,
} satisfies Record<string, Column>;

export type CalendarColumn = keyof typeof BRN_CALENDAR_TABLE_COLUMNS;

export type CalendarRowColumn = Exclude<
	CalendarColumn,
	CalendarReachColumn | CalendarExtendColumn | CalendarSettledColumn
>;

export function calendarOutcomeOf(row: CalendarRow, column: CalendarColumn): string {
	const { event, context }: Column = BRN_CALENDAR_TABLE_COLUMNS[column];
	const step = nextBrnCalendarState<Date, string>(BRN_CALENDAR_TABLE_STARTS[row], event, calendarContext(context));
	const commands = JSON.stringify(step.commands, (_, value: unknown) =>
		typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(0, 10) : value,
	);
	return [calendarRowOf(step.state), step.result, commands].join(' | ');
}
