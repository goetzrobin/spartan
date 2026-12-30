import { BRN_CALENDAR_UTC_DATES, day, offsetDates } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

const closed = (date: Date): boolean => date.getTime() === day('2026-05-15').getTime();
const previous = BRN_CALENDAR_UTC_DATES;
const here = { focused: day('2026-05-15'), month: day('2026-05-01') };

export const BRN_CALENDAR_TABLE_SETTLED_COLUMNS = {
	'change-settled': { event: { type: 'change-settled', outcome: 'emitted', moved: here, previous }, context: {} },
	'change-settled/day-only': {
		event: { type: 'change-settled', outcome: 'emitted', moved: { focused: day('2026-05-15'), month: null }, previous },
		context: {},
	},
	'change-settled/not-moved': {
		event: { type: 'change-settled', outcome: 'emitted', moved: { focused: null, month: null }, previous },
		context: {},
	},
	'change-settled/asked-month': {
		event: { type: 'change-settled', outcome: 'emitted', moved: { focused: null, month: day('2026-06-01') }, previous },
		context: {},
	},
	'change-settled/left-since': {
		event: {
			type: 'change-settled',
			outcome: 'emitted',
			moved: { focused: day('2026-07-03'), month: day('2026-07-01') },
			previous,
		},
		context: {},
	},
	'change-settled/repeated': {
		event: { type: 'change-settled', outcome: 'repeated', moved: here, previous },
		context: {},
	},
	'change-settled/equal': { event: { type: 'change-settled', outcome: 'equal', moved: here, previous }, context: {} },
	'change-settled/refused': {
		event: { type: 'change-settled', outcome: 'refused', moved: here, previous },
		context: {},
	},
	'change-settled/failed': { event: { type: 'change-settled', outcome: 'failed', moved: here, previous }, context: {} },
	'change-settled/destroyed': {
		event: { type: 'change-settled', outcome: 'destroyed', moved: here, previous },
		context: {},
	},
	'change-settled/zone-changed': {
		event: {
			type: 'change-settled',
			outcome: 'emitted',
			moved: { focused: new Date('2026-05-14T15:00:00Z'), month: new Date('2026-04-30T15:00:00Z') },
			previous: offsetDates(9),
		},
		context: {},
	},
	'change-settled/day-closed': {
		event: { type: 'change-settled', outcome: 'emitted', moved: here, previous },
		context: { dateDisabled: closed },
	},
	'change-settled/month-closed': {
		event: { type: 'change-settled', outcome: 'emitted', moved: here, previous },
		context: { min: day('2026-06-10') },
	},
	'change-settled/month-held': {
		event: { type: 'change-settled', outcome: 'emitted', moved: here, previous },
		context: { month: day('2026-05-01') },
	},
	'change-settled/month-held-day-closed': {
		event: { type: 'change-settled', outcome: 'emitted', moved: here, previous },
		context: { month: day('2026-05-01'), dateDisabled: closed },
	},
	'change-settled/day-only-month-closed': {
		event: { type: 'change-settled', outcome: 'emitted', moved: { focused: day('2026-05-15'), month: null }, previous },
		context: { min: day('2026-06-10') },
	},
	'change-settled/not-moved-day-closed': {
		event: { type: 'change-settled', outcome: 'emitted', moved: { focused: null, month: null }, previous },
		context: { dateDisabled: closed },
	},
	'day-focused/day-closed-since': {
		event: { type: 'day-focused', date: day('2026-05-16') },
		context: { dateDisabled: closed },
	},
} satisfies Record<string, CalendarColumnCase>;

export type CalendarSettledColumn = keyof typeof BRN_CALENDAR_TABLE_SETTLED_COLUMNS;
