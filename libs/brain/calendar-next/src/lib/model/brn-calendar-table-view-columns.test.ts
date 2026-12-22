import type { BrnCalendarContext, BrnCalendarEvent } from './brn-calendar-model';
import { day } from './brn-calendar-table-fixture.test';

export interface CalendarColumnCase {
	readonly event: BrnCalendarEvent<Date, string>;
	readonly context: Partial<BrnCalendarContext<Date>>;
}

function cellKey(name: string) {
	return {
		type: 'cell-key-pressed',
		repeat: false,
		key: name,
		modifiers: [],
		direction: 'ltr',
		cell: day('2026-05-01'),
		cause: 'key',
	} as const;
}

export const BRN_CALENDAR_TABLE_VIEW_COLUMNS = {
	'view-opened': { event: { type: 'view-opened', view: 'months' }, context: {} },
	'view-opened/years': { event: { type: 'view-opened', view: 'years' }, context: {} },
	'view-opened/cursor-out-of-range': {
		event: { type: 'view-opened', view: 'months' },
		context: { min: day('2026-07-10') },
	},
	'view-opened/disabled': { event: { type: 'view-opened', view: 'years' }, context: { disabled: true } },
	'view-opened/navigation-disabled': {
		event: { type: 'view-opened', view: 'months' },
		context: { disableNavigation: true },
	},
	'view-opened/years-navigation-disabled': {
		event: { type: 'view-opened', view: 'years' },
		context: { disableNavigation: true },
	},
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
	'month-cell-pressed/navigation-disabled': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: { disableNavigation: true },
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
} satisfies Record<string, CalendarColumnCase>;
