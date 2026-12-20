import type { CalendarRowColumn } from './brn-calendar-table-columns.test';

export const BRN_CALENDAR_TABLE_MONTHS_MOVING: Record<CalendarRowColumn, string> = {
	'day-focus-missed': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/another-day': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/month-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused/same': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused/stale-target': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused/other-month': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused/month-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused/month-elsewhere': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focused/navigation-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'days-blurred': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'days-blurred/month-elsewhere': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-input': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | []',
	'month-input/elsewhere':
		'months-moving 2026-08-15 in 2026-08-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
	'month-input/to-the-selected-day':
		'months-moving 2026-08-20 in 2026-08-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-20"}]',
	'month-input/before-min':
		'months-moving 2026-04-20 in 2026-04-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-04-20"}]',
	'time-zone-input':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
	'key-pressed': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/from-the-day-focus-leaves':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/back-to-the-day-focus-leaves':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter-from-the-day-focus-leaves':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-from-the-day-focus-leaves':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-elsewhere': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/rtl': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/left': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/up': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/down': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/home': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/home-month': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/end': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/end-month': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/page-up': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/page-down': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/shift-page-up': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/shift-page-down': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/alt': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/shift-arrow': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/other': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/skips-disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/blocked': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/space': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter-read-only': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter-disabled-day':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/navigation-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/navigation-disabled-leaving':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/navigation-disabled-enter-outside':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/navigation-disabled-outside':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/month-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/outside': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/disabled-day': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/read-only': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/selected': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/required': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-remove': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-max': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-under-max':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-min': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-start': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-end': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-before': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-same': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-restart': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-lone-end': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-one-day': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-one-day-required':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-same-with-min':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-same-with-min-required':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-at-max': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-over-max': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-at-min': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-under-min': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-before-under-min':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-across-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-excluding-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-excluding-none-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed': 'months 2026-05-15 in 2026-05-01 at 2025-06-01 | accepted | []',
	'previous-month-pressed/blocked':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/min-in-the-first-month':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/navigation-disabled': 'months 2026-05-15 in 2026-05-01 at 2025-06-01 | accepted | []',
	'previous-month-pressed/paged': 'months 2026-05-15 in 2026-05-01 at 2025-06-01 | accepted | []',
	'previous-month-pressed/paged-to-min':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'next-month-pressed/navigation-disabled': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'next-month-pressed/paged': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'next-month-pressed/paged-max-in-the-shown-months':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/month-held': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'next-month-pressed/month-elsewhere': 'months 2026-08-15 in 2026-08-01 at 2027-06-01 | accepted | []',
	'next-month-pressed/cut': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/max-in-the-shown-months':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/max-after-the-shown-months':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/blocked': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/second': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/after-max': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/before-min': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/second-before-min':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/rejected': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/navigation-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-picked': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-picked/after-max': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-picked/before-min': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-picked/rejected': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-picked/navigation-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-input/to-the-asked-month':
		'months-moving 2026-06-15 in 2026-06-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
	'key-pressed/month-held-leaving':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-leaving-back':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-leaving-from-the-day-focus-leaves':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-staying':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'days-blurred/month-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/month-held-inside':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/month-held': 'months 2026-05-15 in 2026-05-01 at 2025-06-01 | accepted | []',
	'month-cell-pressed/month-held':
		'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'next-month-pressed/month-held-two-months': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'key-pressed/month-held-two-months-staying':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-picked/month-held-second':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-input/two-months-keeping-the-day':
		'months-moving 2026-05-15 in 2026-04-01 at 2026-06-01 from 2026-05-01 | accepted | []',
	'next-month-pressed/month-held-paged': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'previous-month-pressed/month-held-paged': 'months 2026-05-15 in 2026-05-01 at 2025-06-01 | accepted | []',
	'key-pressed/month-held-paged-leaving':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/month-held-navigation-disabled': 'months 2026-05-15 in 2026-05-01 at 2027-06-01 | accepted | []',
	'key-pressed/month-held-navigation-disabled-leaving':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-pressed/month-held-navigation-disabled-outside':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-input/navigation-disabled':
		'months-moving 2026-08-15 in 2026-08-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
	'day-focused/min-raised-past-the-held-month':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'days-blurred/min-raised-past-the-held-month':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'key-pressed/min-raised-past-the-held-month':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/min-raised-past-the-held-month': 'months 2026-08-01 in 2026-08-01 at 2027-06-01 | accepted | []',
	'view-opened': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'view-opened/years': 'years 2026-05-15 in 2026-05-01 at 2026-06-01 | accepted | []',
	'view-opened/cursor-out-of-range':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'view-opened/disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'view-opened/navigation-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'view-opened/years-navigation-disabled':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'view-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
	'month-cell-pressed':
		'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'month-cell-pressed/cut':
		'arriving 2026-08-10 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-10","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-10"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'month-cell-pressed/rejected': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-cell-pressed/second':
		'arriving 2026-08-15 in 2026-07-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'month-cell-pressed/navigation-disabled':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'year-cell-pressed': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-cell-pressed/cut': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'year-cell-pressed/rejected': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'cell-focused': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'cell-focused/another-cell': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'cell-focused/next-month': 'months 2026-05-15 in 2026-05-01 at 2026-06-01 | accepted | []',
	'cell-focused/next-year': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'cell-key-pressed':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-07-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-07-01"}]',
	'cell-key-pressed/from-another-cell':
		'months-moving 2026-05-15 in 2026-05-01 at 2028-09-01 from 2028-08-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2028-09-01"}]',
	'cell-key-pressed/from-the-next-month':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-07-01 from 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-07-01"}]',
	'cell-key-pressed/from-the-next-year':
		'months-moving 2026-05-15 in 2026-05-01 at 2027-02-01 from 2027-01-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2027-02-01"}]',
	'cell-key-pressed/rtl':
		'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-05-01"}]',
	'cell-key-pressed/left':
		'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-05-01"}]',
	'cell-key-pressed/up':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-02-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-02-01"}]',
	'cell-key-pressed/down':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-10-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-10-01"}]',
	'cell-key-pressed/home':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-01-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-01-01"}]',
	'cell-key-pressed/end':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-12-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-12-01"}]',
	'cell-key-pressed/page-up':
		'months-moving 2026-05-15 in 2026-05-01 at 2025-06-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2025-06-01"}]',
	'cell-key-pressed/page-down':
		'months-moving 2026-05-15 in 2026-05-01 at 2027-06-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2027-06-01"}]',
	'cell-key-pressed/blocked':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
	'cell-key-pressed/alt': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'cell-key-pressed/other': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'cell-key-pressed/disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/month-elsewhere':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/focus-elsewhere':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/from-closed': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	'month-input/disabled': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | []',
	'month-input/every-day-closed':
		'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | []',
	'month-input/elsewhere-every-day-closed':
		'months-moving 2026-08-15 in 2026-08-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
};
