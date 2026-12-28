import type { CalendarColumn } from './brn-calendar-table-columns.test';
import type { CalendarSettledColumn } from './brn-calendar-table-settled-columns.test';

export const BRN_CALENDAR_TABLE_BEYOND_ASKING: Record<Exclude<CalendarColumn, CalendarSettledColumn>, string> = {
	'day-focus-missed': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/another-day':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/month-held': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focused': 'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-focused/same': 'active 2026-05-15 in 2026-05-01 | accepted | []',
	'day-focused/stale-target':
		'active 2026-05-14 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-14"}]',
	'day-focused/other-month': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focused/month-held':
		'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-focused/month-elsewhere':
		'active 2026-08-20 in 2026-08-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-20"}]',
	'day-focused/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'days-blurred': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'days-blurred/month-elsewhere': 'resting-asking 2026-08-15 in 2026-08-01 asked 2026-06-20 | accepted | []',
	'month-input':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'month-input/elsewhere':
		'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"}]',
	'month-input/to-the-selected-day':
		'arriving 2026-08-20 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-20","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-20"}]',
	'month-input/before-min':
		'arriving 2026-04-20 in 2026-04-01 | accepted | [{"type":"focus-day","date":"2026-04-20","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-20"}]',
	'time-zone-input':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | [{"type":"emit-focused-change","date":"2026-05-15"}]',
	'key-pressed':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/from-the-day-focus-leaves':
		'moving 2026-05-14 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-14","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-14"}]',
	'key-pressed/back-to-the-day-focus-leaves':
		'moving 2026-05-12 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-12","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-12"}]',
	'key-pressed/enter-from-the-day-focus-leaves':
		'arriving 2026-05-13 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-13","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-13","required":false},"reason":"keyboard","cause":"key","moved":{"focused":"2026-05-13","month":null}}]',
	'key-pressed/month-held-from-the-day-focus-leaves':
		'moving 2026-05-14 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-14","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-14"}]',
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
	'key-pressed/alt': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/shift-arrow':
		'moving 2026-04-15 in 2026-04-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'key-pressed/other': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/skips-disabled':
		'moving 2026-05-18 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-18","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-18"}]',
	'key-pressed/blocked':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'key-pressed/disabled': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/enter':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-15","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'key-pressed/space':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-15","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'key-pressed/enter-read-only':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'key-pressed/enter-disabled-day':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/navigation-disabled':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'key-pressed/navigation-disabled-leaving':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'key-pressed/navigation-disabled-enter-outside':
		'moving 2026-05-15 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":null}}]',
	'day-pressed':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-20","required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/navigation-disabled-outside':
		'moving 2026-05-15 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":null,"month":null}}]',
	'day-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":null,"month":"2026-06-01"}}]',
	'day-pressed/outside':
		'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-06-02","month":"2026-06-01"}}]',
	'day-pressed/disabled-day': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-pressed/disabled': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-pressed/read-only':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/selected':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":null,"required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/required':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/multiple':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-15","2026-05-20"],"min":0,"max":null},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-remove':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-15"],"min":0,"max":null},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-20"],"min":0,"max":1},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-under-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"multiple","value":["2026-05-15","2026-05-20"],"min":0,"max":2},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/multiple-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/range-start':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-end':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-before':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-25"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-same':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-restart':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-lone-end':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-one-day':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"empty"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-one-day-required':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":true,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-same-with-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"empty"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-same-with-min-required':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'day-pressed/range-at-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":5,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-over-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":4,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-at-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":5,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-under-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":6,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-before-under-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":3,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-across-disabled':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-excluding-disabled':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":true,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-excluding-none-disabled':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":true,"resetOnSelect":true},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'previous-month-pressed':
		'moving 2026-04-15 in 2026-04-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'previous-month-pressed/blocked':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'previous-month-pressed/min-in-the-first-month':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'previous-month-pressed/disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'previous-month-pressed/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'previous-month-pressed/paged':
		'moving 2026-02-15 in 2026-02-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-02-15","month":"2026-02-01"},{"type":"emit-focused-change","date":"2026-02-15"},{"type":"emit-month-change","month":"2026-02-01"},{"type":"emit-nav-click","step":-1,"month":"2026-02-01"}]',
	'previous-month-pressed/paged-to-min':
		'moving 2026-04-15 in 2026-04-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-04-15","month":"2026-04-01"},{"type":"emit-focused-change","date":"2026-04-15"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'next-month-pressed':
		'moving 2026-06-15 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'next-month-pressed/paged':
		'moving 2026-08-15 in 2026-08-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"},{"type":"emit-nav-click","step":1,"month":"2026-08-01"}]',
	'next-month-pressed/paged-max-in-the-shown-months':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'next-month-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/month-elsewhere':
		'moving-asking 2026-08-15 in 2026-08-01 asked 2026-09-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"},{"type":"emit-nav-click","step":1,"month":"2026-09-01"}]',
	'next-month-pressed/cut':
		'moving 2026-06-10 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-06-10","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-10"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/max-in-the-shown-months':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'next-month-pressed/max-after-the-shown-months':
		'moving 2026-06-15 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/blocked': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-picked':
		'moving 2026-08-15 in 2026-08-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'month-picked/second':
		'moving 2026-08-15 in 2026-07-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'month-picked/after-max':
		'moving 2026-06-15 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'month-picked/before-min':
		'moving 2026-03-15 in 2026-03-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-03-15","month":"2026-03-01"},{"type":"emit-focused-change","date":"2026-03-15"},{"type":"emit-month-change","month":"2026-03-01"}]',
	'month-picked/second-before-min':
		'moving 2026-05-15 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'month-picked/rejected': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-picked/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-picked':
		'moving 2027-05-15 in 2027-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
	'year-picked/after-max':
		'moving 2027-02-10 in 2027-02-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2027-02-10","month":"2027-02-01"},{"type":"emit-focused-change","date":"2027-02-10"},{"type":"emit-month-change","month":"2027-02-01"}]',
	'year-picked/before-min':
		'moving 2025-07-20 in 2025-07-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2025-07-20","month":"2025-07-01"},{"type":"emit-focused-change","date":"2025-07-20"},{"type":"emit-month-change","month":"2025-07-01"}]',
	'year-picked/rejected': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-picked/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-input/to-the-asked-month':
		'arriving 2026-06-20 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-20","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-20"}]',
	'key-pressed/month-held-leaving':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/month-held-leaving-back':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-04-15 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'key-pressed/month-held-leaving-from-the-day-focus-leaves':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-13 from 2026-05-13 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/month-held-staying':
		'moving 2026-05-16 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'days-blurred/month-held': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | accepted | []',
	'day-pressed/month-held-inside':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-05-20","required":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'previous-month-pressed/month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-04-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'month-cell-pressed/month-held':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'next-month-pressed/month-held-two-months':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'key-pressed/month-held-two-months-staying':
		'moving 2026-06-15 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"}]',
	'month-picked/month-held-second':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'month-input/two-months-keeping-the-day':
		'arriving 2026-05-15 in 2026-04-01 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'next-month-pressed/month-held-paged':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"},{"type":"emit-nav-click","step":1,"month":"2026-08-01"}]',
	'previous-month-pressed/month-held-paged':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-02-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-02-01"},{"type":"emit-nav-click","step":-1,"month":"2026-02-01"}]',
	'key-pressed/month-held-paged-leaving':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-04-15 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-04-01"}]',
	'next-month-pressed/month-held-navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/month-held-navigation-disabled-leaving':
		'arriving 2026-05-15 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"}]',
	'day-pressed/month-held-navigation-disabled-outside':
		'moving 2026-05-15 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"day-press","cause":"click","moved":{"focused":null,"month":null}}]',
	'month-input/navigation-disabled':
		'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"}]',
	'day-focused/min-raised-past-the-held-month':
		'active 2026-08-20 in 2026-08-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-20"}]',
	'days-blurred/min-raised-past-the-held-month':
		'resting-asking 2026-08-01 in 2026-08-01 asked 2026-06-20 | accepted | []',
	'key-pressed/min-raised-past-the-held-month':
		'moving-asking 2026-08-01 in 2026-08-01 asked 2026-09-01 from 2026-08-31 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-08-01","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"}]',
	'next-month-pressed/min-raised-past-the-held-month':
		'moving-asking 2026-08-01 in 2026-08-01 asked 2026-09-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-08-01","month":"2026-08-01"},{"type":"emit-month-change","month":"2026-09-01"},{"type":"emit-nav-click","step":1,"month":"2026-09-01"}]',
	'view-opened': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | []',
	'view-opened/years': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | accepted | []',
	'view-opened/cursor-out-of-range':
		'months 2026-07-10 in 2026-07-01 at 2026-07-01 | accepted | [{"type":"emit-focused-change","date":"2026-07-10"},{"type":"emit-month-change","month":"2026-07-01"}]',
	'view-opened/disabled': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'view-opened/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'view-opened/years-navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'view-closed': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed/cut': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed/rejected': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed/second': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed/navigation-disabled':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-cell-pressed': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-cell-pressed/cut': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-cell-pressed/rejected': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-focused': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-focused/another-cell': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-focused/next-month': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-focused/next-year': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/from-another-cell':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/from-the-next-month':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/from-the-next-year':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/rtl': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/left': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/up': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/down': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/home': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/end': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/page-up': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/page-down': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/blocked': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/alt': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/other': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/disabled': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/month-elsewhere':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/focus-elsewhere':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/from-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/disabled': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-input/disabled': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
	'month-input/every-day-closed': 'resting 2026-05-15 in 2026-05-01 | accepted | []',
	'month-input/elsewhere-every-day-closed':
		'resting 2026-08-15 in 2026-08-01 | accepted | [{"type":"emit-focused-change","date":"2026-08-15"}]',
	'day-focus-missed/focus-on-another-day':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/focus-on-a-closed-day':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focus-missed/focus-on-an-outside-day':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-input/focused-day-closed':
		'arriving 2026-05-16 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-16"}]',
	'previous-month-pressed/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'next-month-pressed/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'next-month-pressed/paged-every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-picked/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-picked/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'view-closed/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'year-cell-pressed/every-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'previous-month-pressed/month-held-focused-day-closed':
		'moving-asking 2026-05-16 in 2026-05-01 asked 2026-04-16 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-04-01"},{"type":"emit-nav-click","step":-1,"month":"2026-04-01"}]',
	'next-month-pressed/month-held-focused-day-closed':
		'moving-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'next-month-pressed/month-held-focused-day-closed-next-enabled-day':
		'moving-asking 2026-05-16 in 2026-05-01 asked 2026-06-16 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"},{"type":"emit-nav-click","step":1,"month":"2026-06-01"}]',
	'month-picked/month-held-focused-day-closed':
		'moving-asking 2026-05-16 in 2026-05-01 asked 2026-08-16 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'year-picked/month-held-focused-day-closed':
		'moving-asking 2026-05-16 in 2026-05-01 asked 2027-05-16 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-16","month":"2026-05-01"},{"type":"emit-month-change","month":"2027-05-01"}]',
	'view-closed/focused-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'month-cell-pressed/month-held-focused-day-closed':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/enter-held-with-shift':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | [{"type":"prevent-default","cause":"key"}]',
	'key-pressed/space-held-with-shift':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | [{"type":"prevent-default","cause":"key"}]',
	'cell-key-pressed/enter-held-with-shift':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/enter-held':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | [{"type":"prevent-default","cause":"key"}]',
	'key-pressed/space-held':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | [{"type":"prevent-default","cause":"key"}]',
	'key-pressed/arrow-held':
		'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
	'cell-key-pressed/enter-held': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/space-held': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'cell-key-pressed/arrow-held': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-pressed/the-required-date-read-only':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'key-pressed/enter-on-the-required-date':
		'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'key-pressed/shift-arrow-rtl':
		'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/shift-arrow-right':
		'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/shift-arrow-up':
		'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
	'key-pressed/shift-arrow-down':
		'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
	'key-pressed/shift-home': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'key-pressed/enter-on-a-day-beyond':
		'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key","moved":{"focused":"2026-06-02","month":"2026-06-01"}}]',
	'key-pressed/enter-on-a-day-beyond-month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key","moved":{"focused":null,"month":"2026-06-01"}}]',
	'key-pressed/arrow-on-a-day-beyond':
		'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/arrow-on-a-day-beyond-month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
		'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
	'day-focused/beyond-month-held':
		'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | ignored | []',
	'day-focused/another-beyond': 'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-03 | accepted | []',
	'month-input/with-the-day-beyond':
		'arriving 2026-06-20 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-20","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-20"}]',
	'day-pressed/range-extending-none':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending-over-max':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending-before':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending-on-start':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending-on-end':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending-on-start-with-min':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click","moved":{"focused":"2026-05-20","month":null}}]',
	'day-pressed/range-extending-one-day-required':
		'moving 2026-05-20 in 2026-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"report-kept","cause":"click"},{"type":"emit-focused-change","date":"2026-05-20"}]',
	'month-picked/focusing-a-day':
		'moving 2026-08-15 in 2026-08-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
	'year-picked/focusing-a-day':
		'moving 2027-05-15 in 2027-05-01 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
	'month-picked/focusing-a-day-month-held':
		'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-06-02 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
};
