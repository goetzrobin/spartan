import type { CalendarRowColumn } from './brn-calendar-table-columns.test';

export const BRN_CALENDAR_TABLE_YEARS_MOVING: Record<CalendarRowColumn, string> = {
	'day-focus-missed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/another-day': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/month-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused/same': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused/stale-target': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused/other-month': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused/month-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused/month-elsewhere': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focused/navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'days-blurred': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'days-blurred/month-elsewhere': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-input': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | []',
	'month-input/elsewhere':
		'years-moving 2026-08-15 in 2026-08-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
	'month-input/to-the-selected-day':
		'years-moving 2026-08-20 in 2026-08-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-20"}]',
	'month-input/before-min':
		'years-moving 2026-04-20 in 2026-04-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-04-20"}]',
	'time-zone-input':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
	'key-pressed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/from-the-day-focus-leaves':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/back-to-the-day-focus-leaves':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter-from-the-day-focus-leaves':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-from-the-day-focus-leaves':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-elsewhere': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/rtl': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/left': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/up': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/down': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/home': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/home-month': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/end': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/end-month': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/page-up': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/page-down': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/shift-page-up': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/shift-page-down': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/alt': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/shift-arrow': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/other': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/skips-disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/blocked': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/space': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter-read-only': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/enter-disabled-day':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/navigation-disabled-leaving':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/navigation-disabled-enter-outside':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/navigation-disabled-outside':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/month-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/outside': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/disabled-day': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/read-only': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/selected': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/required': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-remove': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-max': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-under-max':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/multiple-min': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-start': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-end': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-before': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-same': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-restart': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-lone-end': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-one-day': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-one-day-required':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-same-with-min':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-same-with-min-required':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-at-max': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-over-max': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-at-min': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-under-min': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-before-under-min':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-across-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-excluding-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/range-excluding-none-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed': 'years 2026-05-15 in 2026-05-01 at 2015-05-01 | accepted | []',
	'previous-month-pressed/blocked':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/min-in-the-first-month':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/navigation-disabled': 'years 2026-05-15 in 2026-05-01 at 2015-05-01 | accepted | []',
	'previous-month-pressed/paged': 'years 2026-05-15 in 2026-05-01 at 2015-05-01 | accepted | []',
	'previous-month-pressed/paged-to-min':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'next-month-pressed/navigation-disabled': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'next-month-pressed/paged': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'next-month-pressed/paged-max-in-the-shown-months':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/month-held': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'next-month-pressed/month-elsewhere': 'years 2026-08-15 in 2026-08-01 at 2039-05-01 | accepted | []',
	'next-month-pressed/cut': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/max-in-the-shown-months':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/max-after-the-shown-months':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/blocked': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/second': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/after-max': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/before-min': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/second-before-min':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/rejected': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'year-picked': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'year-picked/after-max': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'year-picked/before-min': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'year-picked/rejected': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'year-picked/navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-input/to-the-asked-month':
		'years-moving 2026-06-15 in 2026-06-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
	'key-pressed/month-held-leaving':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-leaving-back':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-leaving-from-the-day-focus-leaves':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/month-held-staying':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'days-blurred/month-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/month-held-inside': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'previous-month-pressed/month-held': 'years 2026-05-15 in 2026-05-01 at 2015-05-01 | accepted | []',
	'month-cell-pressed/month-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/month-held-two-months': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'key-pressed/month-held-two-months-staying':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-picked/month-held-second':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-input/two-months-keeping-the-day':
		'years-moving 2026-05-15 in 2026-04-01 at 2027-05-01 from 2026-05-01 | accepted | []',
	'next-month-pressed/month-held-paged': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'previous-month-pressed/month-held-paged': 'years 2026-05-15 in 2026-05-01 at 2015-05-01 | accepted | []',
	'key-pressed/month-held-paged-leaving':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/month-held-navigation-disabled': 'years 2026-05-15 in 2026-05-01 at 2039-05-01 | accepted | []',
	'key-pressed/month-held-navigation-disabled-leaving':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-pressed/month-held-navigation-disabled-outside':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-input/navigation-disabled':
		'years-moving 2026-08-15 in 2026-08-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
	'day-focused/min-raised-past-the-held-month':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'days-blurred/min-raised-past-the-held-month':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'key-pressed/min-raised-past-the-held-month':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'next-month-pressed/min-raised-past-the-held-month': 'years 2026-08-01 in 2026-08-01 at 2039-05-01 | accepted | []',
	'view-opened': 'months 2026-05-15 in 2026-05-01 at 2027-05-01 | accepted | []',
	'view-opened/years': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'view-opened/cursor-out-of-range': 'months 2026-05-15 in 2026-05-01 at 2027-05-01 | accepted | []',
	'view-opened/disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'view-opened/navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'view-opened/years-navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'view-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
	'month-cell-pressed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-cell-pressed/cut': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-cell-pressed/rejected': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-cell-pressed/second': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-cell-pressed/navigation-disabled':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'year-cell-pressed':
		'months 2026-05-15 in 2026-05-01 at 2029-05-01 | accepted | [{"type":"focus-cell","view":"months","date":"2029-05-01"}]',
	'year-cell-pressed/cut':
		'months 2026-05-15 in 2026-05-01 at 2029-01-01 | accepted | [{"type":"focus-cell","view":"months","date":"2029-01-01"}]',
	'year-cell-pressed/rejected': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'cell-focused': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'cell-focused/another-cell': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'cell-focused/next-month': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'cell-focused/next-year': 'years 2026-05-15 in 2026-05-01 at 2027-05-01 | accepted | []',
	'cell-key-pressed':
		'years-moving 2026-05-15 in 2026-05-01 at 2028-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2028-05-01"}]',
	'cell-key-pressed/from-another-cell':
		'years-moving 2026-05-15 in 2026-05-01 at 2029-08-01 from 2028-08-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2029-08-01"}]',
	'cell-key-pressed/from-the-next-month':
		'years-moving 2026-05-15 in 2026-05-01 at 2028-05-01 from 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2028-05-01"}]',
	'cell-key-pressed/from-the-next-year':
		'years-moving 2026-05-15 in 2026-05-01 at 2028-01-01 from 2027-01-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2028-01-01"}]',
	'cell-key-pressed/rtl':
		'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2026-05-01"}]',
	'cell-key-pressed/left':
		'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2026-05-01"}]',
	'cell-key-pressed/up':
		'years-moving 2026-05-15 in 2026-05-01 at 2023-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2023-05-01"}]',
	'cell-key-pressed/down':
		'years-moving 2026-05-15 in 2026-05-01 at 2031-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2031-05-01"}]',
	'cell-key-pressed/home':
		'years-moving 2026-05-15 in 2026-05-01 at 2016-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2016-05-01"}]',
	'cell-key-pressed/end':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2027-05-01"}]',
	'cell-key-pressed/page-up':
		'years-moving 2026-05-15 in 2026-05-01 at 2015-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2015-05-01"}]',
	'cell-key-pressed/page-down':
		'years-moving 2026-05-15 in 2026-05-01 at 2039-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2039-05-01"}]',
	'cell-key-pressed/blocked':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
	'cell-key-pressed/alt': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'cell-key-pressed/other': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'cell-key-pressed/disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/month-elsewhere':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/focus-elsewhere':
		'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/from-closed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'day-focus-missed/disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	'month-input/disabled': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | []',
	'month-input/every-day-closed': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | []',
	'month-input/elsewhere-every-day-closed':
		'years-moving 2026-08-15 in 2026-08-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
};
