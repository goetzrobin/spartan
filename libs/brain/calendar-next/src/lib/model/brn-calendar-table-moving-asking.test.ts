import type { CalendarRowColumn } from './brn-calendar-table-columns.test';

export const BRN_CALENDAR_TABLE_MOVING_ASKING: Record<CalendarRowColumn, string> = {
	'day-focus-missed':
		'active-asking 2026-05-13 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-13"}]',
	'day-focus-missed/another-day':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focus-missed/month-held':
		'active-asking 2026-05-13 in 2026-05-01 asked 2026-06-20 | accepted | [{"type":"emit-focused-change","date":"2026-05-13"}]',
	'day-focused': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focused/same': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'day-focused/stale-target': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focused/other-month': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focused/month-held': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focused/month-elsewhere':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focused/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'days-blurred': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'days-blurred/month-elsewhere': 'resting-asking 2026-08-15 in 2026-08-01 asked 2026-06-20 | accepted | []',
	'month-input':
		'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'month-input/elsewhere':
		'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"}]',
	'month-input/to-the-selected-day':
		'arriving 2026-08-20 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-20","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-20"}]',
	'month-input/before-min':
		'arriving 2026-04-20 in 2026-04-01 | accepted | [{"type":"focus-day","date":"2026-04-20","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-20"}]',
	'time-zone-input':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
	'key-pressed':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/from-the-day-focus-leaves':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/back-to-the-day-focus-leaves':
		'active 2026-05-13 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"emit-focused-change","date":"2026-05-13"}]',
	'key-pressed/enter-from-the-day-focus-leaves':
		'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-15","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'key-pressed/month-held-from-the-day-focus-leaves':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/month-elsewhere':
		'moving-asking 2026-08-15 in 2026-08-01 asked 2026-09-01 from 2026-08-31 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"}]',
	'key-pressed/rtl':
		'moving 2026-05-14 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-14","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-14"}]',
	'key-pressed/left':
		'moving 2026-05-14 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-14","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-14"}]',
	'key-pressed/up':
		'moving 2026-05-08 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-08","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-08"}]',
	'key-pressed/down':
		'moving 2026-05-22 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-22","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-22"}]',
	'key-pressed/home':
		'moving 2026-05-10 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-10","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-10"}]',
	'key-pressed/home-month':
		'moving 2026-05-01 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-01","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-01"}]',
	'key-pressed/end':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/end-month':
		'moving 2026-05-31 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-31","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-31"}]',
	'key-pressed/page-up':
		'moving 2026-04-15 in 2026-04-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'key-pressed/page-down':
		'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/shift-page-up':
		'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
	'key-pressed/shift-page-down':
		'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
	'key-pressed/alt': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'key-pressed/shift-arrow':
		'moving 2026-04-15 in 2026-04-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'key-pressed/other': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'key-pressed/skips-disabled':
		'moving 2026-05-18 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-18","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-18"}]',
	'key-pressed/blocked': 'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"}]',
	'key-pressed/disabled': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'key-pressed/enter':
		'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-15","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'key-pressed/space':
		'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-15","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'key-pressed/enter-read-only':
		'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"}]',
	'key-pressed/enter-disabled-day':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'key-pressed/navigation-disabled':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/navigation-disabled-leaving':
		'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"}]',
	'key-pressed/navigation-disabled-enter-outside':
		'moving 2026-05-15 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'day-pressed':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-20","required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/navigation-disabled-outside':
		'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":null,"month":null}}]',
	'day-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":null,"month":"2026-06-01"}}]',
	'day-pressed/outside':
		'moving 2026-06-02 in 2026-06-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-06-02","month":"2026-06-01"}}]',
	'day-pressed/disabled-day': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-pressed/disabled': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-pressed/read-only':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/selected':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":null,"required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/required':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/multiple':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-15","2026-05-20"],"min":0,"max":null},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-remove':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-15"],"min":0,"max":null},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-20"],"min":0,"max":1},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-under-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-15","2026-05-20"],"min":0,"max":2},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/range-start':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-end':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-before':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-25"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-same':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-restart':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-lone-end':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-one-day':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"empty"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-one-day-required':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":true,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-same-with-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"empty"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-same-with-min-required':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/range-at-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":5,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-over-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":4,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-at-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":5,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-under-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":6,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-before-under-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":3,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-across-disabled':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-excluding-disabled':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":true,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-excluding-none-disabled':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":true,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'previous-month-pressed':
		'moving 2026-04-15 in 2026-04-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'previous-month-pressed/blocked':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'previous-month-pressed/min-in-the-first-month':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'previous-month-pressed/disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'previous-month-pressed/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'previous-month-pressed/paged':
		'moving 2026-02-15 in 2026-02-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-02-15","month":"2026-02-01"},{"type":"emit-focused-change","date":"2026-02-15"},{"type":"emit-month-change","month":"2026-02-01"},{"type":"emit-nav-click","step":-1,"month":"2026-02-01"}]',
	'previous-month-pressed/paged-to-min':
		'moving 2026-04-15 in 2026-04-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'next-month-pressed':
		'moving 2026-06-15 in 2026-06-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'next-month-pressed/paged':
		'moving 2026-08-15 in 2026-08-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"},{"type":"emit-nav-click","step":1,"month":"2026-08-01"}]',
	'next-month-pressed/paged-max-in-the-shown-months':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'next-month-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/month-elsewhere':
		'moving-asking 2026-08-15 in 2026-08-01 asked 2026-09-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"},{"type":"emit-nav-click","step":1,"month":"2026-09-01"}]',
	'next-month-pressed/cut':
		'moving 2026-06-10 in 2026-06-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/max-in-the-shown-months':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'next-month-pressed/max-after-the-shown-months':
		'moving 2026-06-15 in 2026-06-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/blocked':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-picked':
		'moving 2026-08-15 in 2026-08-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'month-picked/second':
		'moving 2026-08-15 in 2026-07-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'month-picked/after-max':
		'moving 2026-06-15 in 2026-06-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'month-picked/before-min':
		'moving 2026-03-15 in 2026-03-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-03-15","month":"2026-03-01"},{"type":"emit-focused-change","date":"2026-03-15"},{"type":"emit-month-change","month":"2026-03-01"}]',
	'month-picked/second-before-min':
		'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'month-picked/rejected': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-picked/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'year-picked':
		'moving 2027-05-15 in 2027-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
	'year-picked/after-max':
		'moving 2027-02-10 in 2027-02-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2027-02-10","month":"2027-02-01"},{"type":"emit-focused-change","date":"2027-02-10"},{"type":"emit-month-change","month":"2027-02-01"}]',
	'year-picked/before-min':
		'moving 2025-07-20 in 2025-07-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2025-07-20","month":"2025-07-01"},{"type":"emit-focused-change","date":"2025-07-20"},{"type":"emit-month-change","month":"2025-07-01"}]',
	'year-picked/rejected': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'year-picked/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-input/to-the-asked-month':
		'arriving 2026-06-20 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-20","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-20"}]',
	'key-pressed/month-held-leaving':
		'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/month-held-leaving-back':
		'active-asking 2026-05-15 in 2026-05-01 asked 2026-04-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'key-pressed/month-held-leaving-from-the-day-focus-leaves':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/month-held-staying':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'days-blurred/month-held': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'day-pressed/month-held-inside':
		'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-20","required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'previous-month-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-04-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'month-cell-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'next-month-pressed/month-held-two-months':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'key-pressed/month-held-two-months-staying':
		'moving 2026-06-15 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"}]',
	'month-picked/month-held-second':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'month-input/two-months-keeping-the-day':
		'moving 2026-05-15 in 2026-04-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'next-month-pressed/month-held-paged':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"},{"type":"emit-nav-click","step":1,"month":"2026-08-01"}]',
	'previous-month-pressed/month-held-paged':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-02-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-02-01"},{"type":"emit-nav-click","step":-1,"month":"2026-02-01"}]',
	'key-pressed/month-held-paged-leaving':
		'active-asking 2026-05-15 in 2026-05-01 asked 2026-04-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'next-month-pressed/month-held-navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'key-pressed/month-held-navigation-disabled-leaving':
		'active 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"}]',
	'day-pressed/month-held-navigation-disabled-outside':
		'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":null,"month":null}}]',
	'month-input/navigation-disabled':
		'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"}]',
	'day-focused/min-raised-past-the-held-month':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'days-blurred/min-raised-past-the-held-month':
		'resting-asking 2026-08-01 in 2026-08-01 asked 2026-06-20 | accepted | []',
	'key-pressed/min-raised-past-the-held-month':
		'moving-asking 2026-08-01 in 2026-08-01 asked 2026-09-01 from 2026-08-31 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-08-01","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"}]',
	'next-month-pressed/min-raised-past-the-held-month':
		'moving-asking 2026-08-01 in 2026-08-01 asked 2026-09-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-01","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"},{"type":"emit-nav-click","step":1,"month":"2026-09-01"}]',
	'view-opened': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | []',
	'view-opened/years': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | []',
	'view-opened/cursor-out-of-range':
		'months 2026-07-10 in 2026-07-01 at 2026-07-01 | accepted | [{"type":"emit-focused-change","date":"2026-07-10"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'view-opened/disabled': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'view-opened/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'view-opened/years-navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'view-closed': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-cell-pressed': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-cell-pressed/cut': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-cell-pressed/rejected':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-cell-pressed/second': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'month-cell-pressed/navigation-disabled':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'year-cell-pressed': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'year-cell-pressed/cut': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'year-cell-pressed/rejected':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-focused': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-focused/another-cell': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-focused/next-month': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-focused/next-year': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/from-another-cell':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/from-the-next-month':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/from-the-next-year':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/rtl': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/left': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/up': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/down': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/home': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/end': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/page-up': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/page-down':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/blocked': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/alt': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/other': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'cell-key-pressed/disabled': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
	'day-focus-missed/month-elsewhere': 'resting-asking 2026-08-15 in 2026-08-01 asked 2026-06-20 | accepted | []',
	'day-focus-missed/focus-elsewhere': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'day-focus-missed/from-closed': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'day-focus-missed/disabled': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'month-input/disabled': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
	'month-input/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
	'month-input/elsewhere-every-day-closed':
		'resting 2026-08-15 in 2026-08-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
};
