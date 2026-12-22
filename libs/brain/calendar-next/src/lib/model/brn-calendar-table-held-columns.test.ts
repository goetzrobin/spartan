import { day } from './brn-calendar-table-fixture.test';
import type { CalendarColumnCase } from './brn-calendar-table-view-columns.test';

const held = { month: day('2026-05-01') };
const raised = { month: day('2026-03-01'), min: day('2026-08-01') };

function key(name: string) {
	return {
		type: 'key-pressed',
		repeat: false,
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
	'next-month-pressed/month-held-two-months': {
		event: { type: 'next-month-pressed' },
		context: { ...held, numberOfMonths: 2 },
	},
	'key-pressed/month-held-two-months-staying': { event: key('PageDown'), context: { ...held, numberOfMonths: 2 } },
	'month-picked/month-held-second': {
		event: { type: 'month-picked', month: 7, position: 1 },
		context: { ...held, numberOfMonths: 2 },
	},
	'month-input/two-months-keeping-the-day': {
		event: { type: 'month-input' },
		context: { month: day('2026-04-01'), numberOfMonths: 2 },
	},
	'next-month-pressed/month-held-paged': {
		event: { type: 'next-month-pressed' },
		context: { ...held, numberOfMonths: 3, pagedNavigation: true },
	},
	'previous-month-pressed/month-held-paged': {
		event: { type: 'previous-month-pressed' },
		context: { ...held, numberOfMonths: 3, pagedNavigation: true },
	},
	'key-pressed/month-held-paged-leaving': {
		event: key('PageUp'),
		context: { ...held, numberOfMonths: 3, pagedNavigation: true },
	},
	'next-month-pressed/month-held-navigation-disabled': {
		event: { type: 'next-month-pressed' },
		context: { ...held, disableNavigation: true },
	},
	'key-pressed/month-held-navigation-disabled-leaving': {
		event: key('PageDown'),
		context: { ...held, disableNavigation: true },
	},
	'day-pressed/month-held-navigation-disabled-outside': {
		event: { type: 'day-pressed', date: day('2026-06-02'), cause: 'click' },
		context: { ...held, disableNavigation: true },
	},
	'month-input/navigation-disabled': {
		event: { type: 'month-input' },
		context: { month: day('2026-08-10'), disableNavigation: true },
	},
	'day-focused/min-raised-past-the-held-month': {
		event: { type: 'day-focused', date: day('2026-08-20') },
		context: raised,
	},
	'days-blurred/min-raised-past-the-held-month': { event: { type: 'days-blurred' }, context: raised },
	'key-pressed/min-raised-past-the-held-month': {
		event: { ...key('ArrowRight'), date: day('2026-08-31') },
		context: raised,
	},
	'next-month-pressed/min-raised-past-the-held-month': { event: { type: 'next-month-pressed' }, context: raised },
} satisfies Record<string, CalendarColumnCase>;
