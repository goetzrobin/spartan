import type { CalendarReachColumn } from './brn-calendar-table-reach-columns.test';

export const BRN_CALENDAR_TABLE_REACH_PICKING: Record<
	'months' | 'years' | 'months-moving' | 'years-moving',
	Record<CalendarReachColumn, string>
> = {
	months: {
		'day-focus-missed/focus-on-another-day': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-a-closed-day': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-an-outside-day': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-input/focused-day-closed':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2025-05-01 | accepted | []',
		'next-month-pressed/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2027-05-01 | accepted | []',
		'next-month-pressed/paged-every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2027-05-01 | accepted | []',
		'month-picked/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-picked/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'months 2026-05-16 in 2026-05-01 at 2025-05-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed': 'months 2026-05-16 in 2026-05-01 at 2027-05-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'months 2026-05-16 in 2026-05-01 at 2027-05-01 | accepted | []',
		'month-picked/month-held-focused-day-closed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-picked/month-held-focused-day-closed': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'view-closed/focused-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/month-held-focused-day-closed':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	years: {
		'day-focus-missed/focus-on-another-day': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-a-closed-day': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-an-outside-day': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-input/focused-day-closed':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2014-05-01 | accepted | []',
		'next-month-pressed/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2038-05-01 | accepted | []',
		'next-month-pressed/paged-every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2038-05-01 | accepted | []',
		'month-picked/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-picked/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed':
			'months 2026-05-15 in 2026-05-01 at 2029-05-01 | accepted | [{"type":"focus-cell","view":"months","date":"2029-05-01"}]',
		'previous-month-pressed/month-held-focused-day-closed':
			'years 2026-05-16 in 2026-05-01 at 2014-05-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed': 'years 2026-05-16 in 2026-05-01 at 2038-05-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'years 2026-05-16 in 2026-05-01 at 2038-05-01 | accepted | []',
		'month-picked/month-held-focused-day-closed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-picked/month-held-focused-day-closed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'view-closed/focused-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/month-held-focused-day-closed': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
	},
	'months-moving': {
		'day-focus-missed/focus-on-another-day':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-a-closed-day':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-an-outside-day':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'month-input/focused-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2025-06-01 | accepted | []',
		'next-month-pressed/every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
		'next-month-pressed/paged-every-day-closed': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
		'month-picked/every-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'year-picked/every-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/every-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'previous-month-pressed/month-held-focused-day-closed':
			'months 2026-05-16 in 2026-05-01 at 2025-06-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed': 'months 2026-05-16 in 2026-05-01 at 2027-06-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'months 2026-05-16 in 2026-05-01 at 2027-06-01 | accepted | []',
		'month-picked/month-held-focused-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'year-picked/month-held-focused-day-closed':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'view-closed/focused-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/month-held-focused-day-closed':
			'arriving-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	'years-moving': {
		'day-focus-missed/focus-on-another-day':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-a-closed-day':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-focus-missed/focus-on-an-outside-day':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'month-input/focused-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-16"}]',
		'previous-month-pressed/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2015-05-01 | accepted | []',
		'next-month-pressed/every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
		'next-month-pressed/paged-every-day-closed': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
		'month-picked/every-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'year-picked/every-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'view-closed/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/every-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'year-cell-pressed/every-day-closed':
			'months 2026-05-15 in 2026-05-01 at 2029-05-01 | accepted | [{"type":"focus-cell","view":"months","date":"2029-05-01"}]',
		'previous-month-pressed/month-held-focused-day-closed':
			'years 2026-05-16 in 2026-05-01 at 2015-05-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed': 'years 2026-05-16 in 2026-05-01 at 2039-05-01 | accepted | []',
		'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
			'years 2026-05-16 in 2026-05-01 at 2039-05-01 | accepted | []',
		'month-picked/month-held-focused-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'year-picked/month-held-focused-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'view-closed/focused-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
		'month-cell-pressed/month-held-focused-day-closed':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	},
};
