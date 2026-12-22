import type { CalendarExtendColumn } from './brn-calendar-table-extend-columns.test';
import type { CalendarRow } from './brn-calendar-table-fixture.test';

export const BRN_CALENDAR_TABLE_EXTEND: Record<
	Exclude<CalendarRow, 'beyond' | 'beyond-asking'>,
	Record<CalendarExtendColumn, string>
> = {
	pristine: {
		'key-pressed/enter-held-with-shift': 'pristine | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift': 'pristine | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'pristine | ignored | []',
		'key-pressed/enter-held': 'pristine | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held': 'pristine | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'pristine | ignored | []',
		'cell-key-pressed/space-held': 'pristine | ignored | []',
		'cell-key-pressed/arrow-held': 'pristine | ignored | []',
		'day-pressed/the-required-date-read-only':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'pristine | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond': 'pristine | ignored | []',
		'day-pressed/range-extending-none':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"}]',
		'day-pressed/range-extending-on-end':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"}]',
		'day-pressed/range-extending-one-day-required':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"}]',
		'month-picked/focusing-a-day':
			'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'arriving 2027-05-15 in 2027-05-01 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	resting: {
		'key-pressed/enter-held-with-shift':
			'resting 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'resting 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'key-pressed/enter-held': 'resting 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held': 'resting 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'cell-key-pressed/space-held': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'resting 2026-05-15 in 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond':
			'resting 2026-06-15 in 2026-06-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'arriving 2027-05-15 in 2027-05-01 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	active: {
		'key-pressed/enter-held-with-shift':
			'active 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'active 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'key-pressed/enter-held': 'active 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held': 'active 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'cell-key-pressed/space-held': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'active 2026-05-15 in 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond':
			'arriving 2026-06-15 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'moving 2026-08-15 in 2026-08-01 from 2026-05-15 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	arriving: {
		'key-pressed/enter-held-with-shift':
			'arriving 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'arriving 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'key-pressed/enter-held':
			'arriving 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held':
			'arriving 2026-05-15 in 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'cell-key-pressed/space-held': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'arriving 2026-05-15 in 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond': 'beyond 2026-05-15 in 2026-05-01 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond':
			'arriving 2026-06-15 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'arriving 2027-05-15 in 2027-05-01 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	moving: {
		'key-pressed/enter-held-with-shift':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'key-pressed/enter-held':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held':
			'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'cell-key-pressed/space-held': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'cell-key-pressed/arrow-held': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'day-focused/another-beyond': 'moving 2026-05-15 in 2026-05-01 from 2026-05-13 | ignored | []',
		'month-input/with-the-day-beyond':
			'arriving 2026-06-15 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'moving 2026-08-15 in 2026-08-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	'resting-asking': {
		'key-pressed/enter-held-with-shift':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'key-pressed/enter-held':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held':
			'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'cell-key-pressed/space-held': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'cell-key-pressed/arrow-held': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond':
			'resting 2026-06-20 in 2026-06-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-20"}]',
		'day-pressed/range-extending-none':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'arriving 2027-05-15 in 2027-05-01 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	'active-asking': {
		'key-pressed/enter-held-with-shift':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'key-pressed/enter-held':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'cell-key-pressed/space-held': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'cell-key-pressed/arrow-held': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'active-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond':
			'arriving 2026-06-20 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-20","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-20"}]',
		'day-pressed/range-extending-none':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-15 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'moving 2026-08-15 in 2026-08-01 from 2026-05-15 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'active-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	'arriving-asking': {
		'key-pressed/enter-held-with-shift':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'key-pressed/enter-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'cell-key-pressed/space-held': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'cell-key-pressed/arrow-held': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-02 | accepted | []',
		'day-focused/another-beyond':
			'beyond-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 on 2026-06-03 | accepted | []',
		'month-input/with-the-day-beyond':
			'arriving 2026-06-20 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-20","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-20"}]',
		'day-pressed/range-extending-none':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'arriving 2026-05-20 in 2026-05-01 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'arriving 2026-08-15 in 2026-08-01 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'arriving 2027-05-15 in 2027-05-01 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	'moving-asking': {
		'key-pressed/enter-held-with-shift':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held-with-shift':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/enter-held-with-shift':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'key-pressed/enter-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/space-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/arrow-held':
			'moving 2026-05-21 in 2026-05-01 from 2026-05-20 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-21","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-21"}]',
		'cell-key-pressed/enter-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'cell-key-pressed/space-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'cell-key-pressed/arrow-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'day-pressed/the-required-date-read-only':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/enter-on-the-required-date':
			'active 2026-05-20 in 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"report-kept","cause":"key"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'key-pressed/shift-arrow-rtl':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-right':
			'moving 2026-06-15 in 2026-06-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-15","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-15"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/shift-arrow-up':
			'moving 2025-05-15 in 2025-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2025-05-15","month":"2025-05-01"},{"type":"emit-focused-change","date":"2025-05-15"},{"type":"emit-month-change","month":"2025-05-01"}]',
		'key-pressed/shift-arrow-down':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-15 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'key-pressed/shift-home': 'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"propose-change","selection":{"mode":"single","value":"2026-06-02","required":false},"reason":"keyboard","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond':
			'moving 2026-06-03 in 2026-06-01 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-03","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-03"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-03 from 2026-06-02 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'arriving 2026-06-02 in 2026-06-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-day","date":"2026-06-02","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-02"},{"type":"emit-month-change","month":"2026-06-01"}]',
		'day-focused/beyond-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'day-focused/another-beyond':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-20 from 2026-05-13 | ignored | []',
		'month-input/with-the-day-beyond':
			'arriving 2026-06-20 in 2026-06-01 | accepted | [{"type":"focus-day","date":"2026-06-20","month":"2026-06-01"},{"type":"emit-focused-change","date":"2026-06-20"}]',
		'day-pressed/range-extending-none':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-15","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-over-max':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":0,"max":3,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-before':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-28"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-end':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"complete","start":"2026-05-20","end":"2026-05-20"},"required":false,"min":0,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-on-start-with-min':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"propose-change","selection":{"mode":"range","value":{"kind":"started","start":"2026-05-20"},"required":false,"min":1,"max":null,"excludeDisabled":false,"resetOnSelect":false},"reason":"day-press","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'day-pressed/range-extending-one-day-required':
			'moving 2026-05-20 in 2026-05-01 from 2026-05-13 | accepted | [{"type":"report-kept","cause":"click"},{"type":"focus-day","date":"2026-05-20","month":"2026-05-01"},{"type":"emit-focused-change","date":"2026-05-20"}]',
		'month-picked/focusing-a-day':
			'moving 2026-08-15 in 2026-08-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-08-15","month":"2026-08-01"},{"type":"emit-focused-change","date":"2026-08-15"},{"type":"emit-month-change","month":"2026-08-01"}]',
		'year-picked/focusing-a-day':
			'moving 2027-05-15 in 2027-05-01 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2027-05-15","month":"2027-05-01"},{"type":"emit-focused-change","date":"2027-05-15"},{"type":"emit-month-change","month":"2027-05-01"}]',
		'month-picked/focusing-a-day-month-held':
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 from 2026-05-13 | accepted | [{"type":"focus-day","date":"2026-05-15","month":"2026-05-01"},{"type":"emit-month-change","month":"2026-08-01"}]',
	},
	months: {
		'key-pressed/enter-held-with-shift': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/space-held-with-shift': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held-with-shift':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/enter-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/space-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/space-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-06-01"}]',
		'day-pressed/the-required-date-read-only': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/enter-on-the-required-date': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-rtl': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-right': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-up': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-down': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-home': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond-month-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-month-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focused/beyond-month-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focused/another-beyond': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-input/with-the-day-beyond':
			'months 2026-06-15 in 2026-06-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-over-max': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-before': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-end': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start-with-min': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-one-day-required': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-picked/focusing-a-day': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day-month-held': 'months 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
	},
	years: {
		'key-pressed/enter-held-with-shift': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/space-held-with-shift': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held-with-shift':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/enter-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/space-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held':
			'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/space-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2027-05-01"}]',
		'day-pressed/the-required-date-read-only': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/enter-on-the-required-date': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-rtl': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-right': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-up': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-down': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/shift-home': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond-month-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-month-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focused/beyond-month-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-focused/another-beyond': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-input/with-the-day-beyond':
			'years 2026-06-15 in 2026-06-01 at 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-over-max': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-before': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-end': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start-with-min': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'day-pressed/range-extending-one-day-required': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'year-picked/focusing-a-day': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day-month-held': 'years 2026-05-15 in 2026-05-01 at 2026-05-01 | ignored | []',
	},
	'months-moving': {
		'key-pressed/enter-held-with-shift':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/space-held-with-shift':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held-with-shift':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/enter-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/space-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-held': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/space-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-07-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"months","date":"2026-07-01"}]',
		'day-pressed/the-required-date-read-only':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/enter-on-the-required-date':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-rtl':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-right':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-up': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-down':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-home': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-focused/beyond-month-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-focused/another-beyond': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'month-input/with-the-day-beyond':
			'months-moving 2026-06-15 in 2026-06-01 at 2026-06-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-over-max':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-before':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-end':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start-with-min':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-one-day-required':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'year-picked/focusing-a-day': 'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day-month-held':
			'months-moving 2026-05-15 in 2026-05-01 at 2026-06-01 from 2026-05-01 | ignored | []',
	},
	'years-moving': {
		'key-pressed/enter-held-with-shift':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/space-held-with-shift':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held-with-shift':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'key-pressed/enter-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/space-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'cell-key-pressed/enter-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | [{"type":"prevent-default","cause":"key"}]',
		'cell-key-pressed/space-held': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'cell-key-pressed/arrow-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2028-05-01 from 2026-05-01 | accepted | [{"type":"prevent-default","cause":"key"},{"type":"focus-cell","view":"years","date":"2028-05-01"}]',
		'day-pressed/the-required-date-read-only':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/enter-on-the-required-date':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-rtl': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-right':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-up': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-arrow-down':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/shift-home': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/enter-on-a-day-beyond-month-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-month-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'key-pressed/arrow-on-a-day-beyond-that-is-the-last':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-focused/beyond-month-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-focused/another-beyond': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'month-input/with-the-day-beyond':
			'years-moving 2026-06-15 in 2026-06-01 at 2027-05-01 from 2026-05-01 | accepted | [{"type":"emit-focused-change","date":"2026-06-15"}]',
		'day-pressed/range-extending-none':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-over-max':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-before':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-end':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-on-start-with-min':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'day-pressed/range-extending-one-day-required':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'year-picked/focusing-a-day': 'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
		'month-picked/focusing-a-day-month-held':
			'years-moving 2026-05-15 in 2026-05-01 at 2027-05-01 from 2026-05-01 | ignored | []',
	},
};
