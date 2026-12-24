import type { CalendarRow } from './brn-calendar-table-fixture.test';
import type { CalendarSettledColumn } from './brn-calendar-table-settled-columns.test';

export const BRN_CALENDAR_TABLE_SETTLED: Record<CalendarRow, Record<CalendarSettledColumn, string>> = {
	pristine: {
		'change-settled': 'pristine | ignored | []',
		'change-settled/day-only': 'pristine | ignored | []',
		'change-settled/not-moved': 'pristine | ignored | []',
		'change-settled/asked-month': 'pristine | ignored | []',
		'change-settled/left-since': 'pristine | ignored | []',
		'change-settled/repeated': 'pristine | ignored | []',
		'change-settled/equal': 'pristine | ignored | []',
		'change-settled/refused': 'pristine | ignored | []',
		'change-settled/failed': 'pristine | ignored | []',
		'change-settled/destroyed': 'pristine | ignored | []',
		'change-settled/zone-changed': 'pristine | ignored | []',
		'change-settled/day-closed': 'pristine | ignored | []',
		'change-settled/month-closed': 'pristine | ignored | []',
		'change-settled/month-held': 'pristine | ignored | []',
		'change-settled/month-held-day-closed': 'pristine | ignored | []',
		'change-settled/day-only-month-closed': 'pristine | ignored | []',
		'change-settled/not-moved-day-closed': 'pristine | ignored | []',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	resting: {
		'change-settled':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/left-since': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'resting 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'resting 2026-06-10 in 2026-06-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'resting 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'resting 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'resting 2026-06-10 in 2026-06-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'resting 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	active: {
		'change-settled':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/left-since': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	arriving: {
		'change-settled':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/left-since': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	beyond: {
		'change-settled':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | ignored | []',
		'change-settled/asked-month': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | ignored | []',
		'change-settled/left-since': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | ignored | []',
		'change-settled/repeated':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | ignored | []',
		'change-settled/zone-changed':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	moving: {
		'change-settled':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'change-settled/asked-month': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'change-settled/left-since': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'change-settled/repeated':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'change-settled/zone-changed':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'arriving 2026-06-10 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
	},
	'resting-asking': {
		'change-settled':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/asked-month':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/left-since': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/repeated':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/equal':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/refused':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/failed':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/destroyed': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/zone-changed': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/day-closed':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-closed':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held-day-closed':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only-month-closed':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved-day-closed': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	'active-asking': {
		'change-settled':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/asked-month':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/left-since': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/repeated':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/equal':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/refused':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/failed':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/destroyed': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/zone-changed': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/day-closed':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-closed':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held-day-closed':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only-month-closed':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved-day-closed': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	'arriving-asking': {
		'change-settled':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/asked-month':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/left-since': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/repeated':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/equal':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/refused':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/failed':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/destroyed': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/zone-changed': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'change-settled/day-closed':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-closed':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held-day-closed':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only-month-closed':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved-day-closed': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	'beyond-asking': {
		'change-settled':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
		'change-settled/asked-month':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/left-since': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
		'change-settled/repeated':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/equal':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/refused':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/failed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/destroyed': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
		'change-settled/zone-changed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
		'change-settled/day-closed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-closed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held-day-closed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only-month-closed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved-day-closed':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
		'day-focused/day-closed-since':
			'active 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
	},
	'moving-asking': {
		'change-settled':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'change-settled/asked-month':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/left-since':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'change-settled/repeated':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/equal':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/refused':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/failed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/destroyed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'change-settled/zone-changed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'change-settled/day-closed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-closed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/month-held-day-closed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/day-only-month-closed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved-day-closed':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'day-focused/day-closed-since':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	},
	months: {
		'change-settled':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/left-since': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'months 2026-05-16 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'months 2026-06-10 in 2026-06-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'months 2026-05-16 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'months 2026-06-10 in 2026-06-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'months 2026-05-16 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
	},
	years: {
		'change-settled':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/left-since': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'years 2026-05-16 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'years 2026-06-10 in 2026-06-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'years 2026-05-16 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'years 2026-06-10 in 2026-06-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'years 2026-05-16 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
	},
	'months-moving': {
		'change-settled':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'change-settled/left-since': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'months-moving 2026-05-16 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'months-moving 2026-06-10 in 2026-06-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'months-moving 2026-05-16 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'months-moving 2026-06-10 in 2026-06-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'months-moving 2026-05-16 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	},
	'years-moving': {
		'change-settled':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
		'change-settled/not-moved': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'change-settled/asked-month': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'change-settled/left-since': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'change-settled/repeated':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/equal':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/refused':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/failed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/destroyed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'change-settled/zone-changed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-closed':
			'years-moving 2026-05-16 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-closed':
			'years-moving 2026-06-10 in 2026-06-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/month-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/month-held-day-closed':
			'years-moving 2026-05-16 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"},{"type":"emit-month-change","month":"2026-05-01"}]',
		'change-settled/day-only-month-closed':
			'years-moving 2026-06-10 in 2026-06-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'change-settled/not-moved-day-closed':
			'years-moving 2026-05-16 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'day-focused/day-closed-since':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	},
};
