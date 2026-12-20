import { day } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

export const BRN_CALENDAR_TABLE_MISSED_COLUMNS = {
	'day-focus-missed/month-elsewhere': {
		event: { type: 'day-focus-missed', date: day('2026-08-15') },
		context: { month: day('2026-08-01') },
	},
	'month-input/disabled': { event: { type: 'month-input' }, context: { disabled: true } },
	'month-input/every-day-closed': { event: { type: 'month-input' }, context: { isDateDisabled: () => true } },
	'month-input/elsewhere-every-day-closed': {
		event: { type: 'month-input' },
		context: { month: day('2026-08-10'), isDateDisabled: () => true },
	},
} satisfies Record<string, CalendarColumnCase>;
