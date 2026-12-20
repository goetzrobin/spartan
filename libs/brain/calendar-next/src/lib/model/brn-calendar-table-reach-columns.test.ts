import { day } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

const closed = { dateDisabled: () => true };
const heldOnAClosedDay = { month: day('2026-05-01'), dateDisabled: (date: Date) => date.getUTCDate() === 15 };

export const BRN_CALENDAR_TABLE_REACH_COLUMNS = {
	'day-focus-missed/focus-on-another-day': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'on-day', date: day('2026-05-18') } },
		context: {},
	},
	'day-focus-missed/focus-on-a-closed-day': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'on-day', date: day('2026-05-18') } },
		context: { dateDisabled: (date) => date.getUTCDate() === 18 },
	},
	'day-focus-missed/focus-on-an-outside-day': {
		event: {
			type: 'day-focus-missed',
			date: day('2026-05-15'),
			focus: { kind: 'on-outside-day', date: day('2026-04-28'), month: day('2026-05-01') },
		},
		context: {},
	},
	'month-input/focused-day-closed': {
		event: { type: 'month-input' },
		context: { dateDisabled: (date) => date.getUTCDate() === 15 },
	},
	'previous-month-pressed/every-day-closed': { event: { type: 'previous-month-pressed' }, context: closed },
	'next-month-pressed/every-day-closed': { event: { type: 'next-month-pressed' }, context: closed },
	'next-month-pressed/paged-every-day-closed': {
		event: { type: 'next-month-pressed' },
		context: { ...closed, numberOfMonths: 3, pagedNavigation: true },
	},
	'month-picked/every-day-closed': { event: { type: 'month-picked', month: 7, position: 0 }, context: closed },
	'year-picked/every-day-closed': { event: { type: 'year-picked', year: 2027, position: 0 }, context: closed },
	'view-closed/every-day-closed': { event: { type: 'view-closed' }, context: closed },
	'month-cell-pressed/every-day-closed': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: closed,
	},
	'year-cell-pressed/every-day-closed': {
		event: { type: 'year-cell-pressed', year: day('2029-01-01') },
		context: closed,
	},
	'previous-month-pressed/month-held-focused-day-closed': {
		event: { type: 'previous-month-pressed' },
		context: heldOnAClosedDay,
	},
	'next-month-pressed/month-held-focused-day-closed': {
		event: { type: 'next-month-pressed' },
		context: heldOnAClosedDay,
	},
	'next-month-pressed/month-held-focused-day-closed-next-enabled-day': {
		event: { type: 'next-month-pressed' },
		context: { ...heldOnAClosedDay, tabStop: 'next-enabled-day' },
	},
	'month-picked/month-held-focused-day-closed': {
		event: { type: 'month-picked', month: 7, position: 0 },
		context: heldOnAClosedDay,
	},
	'year-picked/month-held-focused-day-closed': {
		event: { type: 'year-picked', year: 2027, position: 0 },
		context: heldOnAClosedDay,
	},
	'view-closed/focused-day-closed': {
		event: { type: 'view-closed' },
		context: { dateDisabled: (date) => date.getUTCDate() === 15 },
	},
	'month-cell-pressed/month-held-focused-day-closed': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: heldOnAClosedDay,
	},
} satisfies Record<string, CalendarColumnCase>;

export type CalendarReachColumn = keyof typeof BRN_CALENDAR_TABLE_REACH_COLUMNS;
