import type { CalendarReachColumn } from './brn-calendar-table-reach-columns.test';

export const BRN_CALENDAR_TABLE_REACH_DAYS: Record<
	'pristine' | 'resting' | 'active' | 'arriving' | 'moving',
	Record<CalendarReachColumn, string>
> = {
	pristine: {
		'day-focus-missed/focus-on-another-day': 'pristine | ignored | []',
		'day-focus-missed/focus-on-a-closed-day': 'pristine | ignored | []',
		'day-focus-missed/focus-on-an-outside-day': 'pristine | ignored | []',
		'month-input/focused-day-closed': 'pristine | ignored | []',
		'previous-month-pressed/every-day-closed': 'pristine | ignored | []',
		'next-month-pressed/every-day-closed': 'pristine | ignored | []',
		'next-month-pressed/paged-every-day-closed': 'pristine | ignored | []',
		'month-picked/every-day-closed': 'pristine | ignored | []',
		'year-picked/every-day-closed': 'pristine | ignored | []',
		'view-closed/every-day-closed': 'pristine | ignored | []',
		'month-cell-pressed/every-day-closed': 'pristine | ignored | []',
		'year-cell-pressed/every-day-closed': 'pristine | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'resting-asking 2026-05-01 in 2026-05-01 asked 2026-04-01 | accepted | [{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
		'next-month-pressed/month-held-focused-day-closed':
			'resting-asking 2026-05-01 in 2026-05-01 asked 2026-06-01 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'resting-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'month-picked/month-held-focused-day-closed':
			'resting-asking 2026-05-01 in 2026-05-01 asked 2026-08-01 | accepted | [{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/month-held-focused-day-closed':
			'resting-asking 2026-05-01 in 2026-05-01 asked 2027-05-01 | accepted | [{"type":"emit-month-change","month":"2027-05-01"}]',
		'view-closed/focused-day-closed': 'pristine | ignored | []',
		'month-cell-pressed/month-held-focused-day-closed': 'pristine | ignored | []',
	},
	resting: {
		'day-focus-missed/focus-on-another-day': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-a-closed-day': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-an-outside-day': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'month-input/focused-day-closed':
			'resting 2026-05-16 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'next-month-pressed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'next-month-pressed/paged-every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'month-picked/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'year-picked/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'month-cell-pressed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'resting-asking 2026-05-16 in 2026-05-01 asked 2026-04-16 | accepted | [{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
		'next-month-pressed/month-held-focused-day-closed':
			'resting-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'resting-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'month-picked/month-held-focused-day-closed':
			'resting-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 | accepted | [{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/month-held-focused-day-closed':
			'resting-asking 2026-05-16 in 2026-05-01 asked 2027-05-16 | accepted | [{"type":"emit-month-change","month":"2027-05-01"}]',
		'view-closed/focused-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'month-cell-pressed/month-held-focused-day-closed': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
	},
	active: {
		'day-focus-missed/focus-on-another-day': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-a-closed-day': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-an-outside-day': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'month-input/focused-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'next-month-pressed/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'next-month-pressed/paged-every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'month-picked/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'year-picked/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'month-cell-pressed/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-04-16 | accepted | [{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
		'next-month-pressed/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'month-picked/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 | accepted | [{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2027-05-16 | accepted | [{"type":"emit-month-change","month":"2027-05-01"}]',
		'view-closed/focused-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'month-cell-pressed/month-held-focused-day-closed': 'active 2026-05-15 in 2026-05-01 | ignored | []',
	},
	arriving: {
		'day-focus-missed/focus-on-another-day':
			'active 2026-05-18 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-18"}]',
		'day-focus-missed/focus-on-a-closed-day': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'day-focus-missed/focus-on-an-outside-day': 'beyond 2026-05-15 in 2026-05-01 on 2026-04-28 | accepted | []',
		'month-input/focused-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'next-month-pressed/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'next-month-pressed/paged-every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'month-picked/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'year-picked/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'month-cell-pressed/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2026-04-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
		'next-month-pressed/month-held-focused-day-closed':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'month-picked/month-held-focused-day-closed':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/month-held-focused-day-closed':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2027-05-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'view-closed/focused-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'month-cell-pressed/month-held-focused-day-closed': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
	},
	moving: {
		'day-focus-missed/focus-on-another-day':
			'active 2026-05-18 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-18"}]',
		'day-focus-missed/focus-on-a-closed-day': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'day-focus-missed/focus-on-an-outside-day': 'beyond 2026-05-15 in 2026-05-01 on 2026-04-28 | accepted | []',
		'month-input/focused-day-closed':
			'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'next-month-pressed/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'next-month-pressed/paged-every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'month-picked/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'year-picked/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'view-closed/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'month-cell-pressed/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'year-cell-pressed/every-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-04-16 | accepted | [{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
		'next-month-pressed/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 | accepted | [{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
		'month-picked/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 | accepted | [{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/month-held-focused-day-closed':
			'active-asking 2026-05-16 in 2026-05-01 asked 2027-05-16 | accepted | [{"type":"emit-month-change","month":"2027-05-01"}]',
		'view-closed/focused-day-closed': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'month-cell-pressed/month-held-focused-day-closed':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
	},
};
