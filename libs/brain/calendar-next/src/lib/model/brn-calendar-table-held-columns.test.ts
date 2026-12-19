import { day } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

const held = { month: day('2026-05-01') };

function key(name: string) {
	return {
		type: 'key-pressed',
		key: name,
		modifiers: [],
		direction: 'ltr',
		date: day('2026-05-15'),
		cause: 'key',
	} as const;
}

export const BRN_CALENDAR_TABLE_HELD_COLUMNS = {
	'month-input/to-the-asked-month': { event: { type: 'month-input' }, context: { month: day('2026-06-10') } },
	'key-pressed/month-held-leaving': { event: key('PageDown'), context: held },
	'key-pressed/month-held-leaving-back': { event: key('PageUp'), context: held },
	'key-pressed/month-held-leaving-from-the-day-focus-leaves': {
		event: { ...key('PageDown'), date: day('2026-05-13') },
		context: held,
	},
	'key-pressed/month-held-staying': { event: key('ArrowRight'), context: held },
	'days-blurred/month-held': { event: { type: 'days-blurred' }, context: held },
	'day-pressed/month-held-inside': {
		event: { type: 'day-pressed', date: day('2026-05-20'), cause: 'click' },
		context: held,
	},
	'previous-month-pressed/month-held': { event: { type: 'previous-month-pressed' }, context: held },
	'month-cell-pressed/month-held': {
		event: { type: 'month-cell-pressed', month: day('2026-08-01') },
		context: held,
	},
} satisfies Record<string, CalendarColumnCase>;
