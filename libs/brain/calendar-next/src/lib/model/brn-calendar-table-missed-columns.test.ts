import { day } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

export const BRN_CALENDAR_TABLE_MISSED_COLUMNS = {
	'day-focus-missed/month-elsewhere': {
		event: { type: 'day-focus-missed', date: day('2026-08-15'), focus: { kind: 'on-day', date: day('2026-05-13') } },
		context: { month: day('2026-08-01') },
	},
	'day-focus-missed/focus-elsewhere': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'elsewhere' } },
		context: {},
	},
	'day-focus-missed/from-closed': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'on-day', date: day('2026-05-13') } },
		context: { isDateDisabled: (date) => date.getUTCDate() === 13 },
	},
	'day-focus-missed/disabled': {
		event: { type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'on-day', date: day('2026-05-13') } },
		context: { disabled: true },
	},
	'month-input/disabled': { event: { type: 'month-input' }, context: { disabled: true } },
	'month-input/every-day-closed': { event: { type: 'month-input' }, context: { isDateDisabled: () => true } },
	'month-input/elsewhere-every-day-closed': {
		event: { type: 'month-input' },
		context: { month: day('2026-08-10'), isDateDisabled: () => true },
	},
} satisfies Record<string, CalendarColumnCase>;
