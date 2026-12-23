import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { nextBrnFormControlState } from './brn-form-control-steps';
import {
	CHANGE_LISTENER,
	type ColumnName,
	columns,
	configuring,
	context,
	outcomeOf,
	ready,
	reportedAfter,
	type Row,
	rowOf,
	starts,
	TOUCH_LISTENER,
	touching,
} from './brn-form-control-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	configuring: {
		'value-input-changed':
			'configuring/input/awaiting-render | accepted | {"value":true,"initialValue":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'configuring/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'configuring | ignored | {} | []',
		'default-value-input-changed':
			'configuring/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'disabled-input-changed':
			'configuring | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'configuring | ignored | {} | []',
		'governor-disabled-changed':
			'configuring | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'configuring | ignored | {} | []',
		'field-disabled-changed':
			'configuring | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'configuring | ignored | {} | []',
		'readonly-input-changed':
			'configuring | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'configuring | ignored | {} | []',
		'id-input-changed': 'configuring | ignored | {} | []',
		initialised:
			'ready | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"self"},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'initialised/start':
			'ready | accepted | {"kind":"ready","value":true,"initialValue":true,"formWrite":{"kind":"awaited"},"owner":{"kind":"self"},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'start-changed': 'configuring | ignored | {} | []',
		'start-changed/start': 'configuring | ignored | {} | []',
		rendered: 'configuring | ignored | {} | []',
		'label-resolved': 'configuring | ignored | {} | []',
		'label-resolved/other': 'configuring | ignored | {} | []',
		'label-resolved/field': 'configuring | ignored | {} | []',
		'label-resolved/none': 'configuring | ignored | {} | []',
		'form-value-written':
			'configuring/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'configuring | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'configuring | ignored | {} | []',
		'form-change-registered':
			'configuring/form | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'configuring | ignored | {} | []',
		'change-proposed': 'configuring | ignored | {} | []',
		'change-proposed/same': 'configuring | ignored | {} | []',
		'change-proposed/same-announced': 'configuring | ignored | {} | []',
		'change-proposed/same-reported': 'configuring | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'configuring | ignored | {} | []',
		'change-proposed/clear-press': 'configuring | ignored | {} | []',
		'change-proposed/escape-key': 'configuring | ignored | {} | []',
		'change-proposed/chip-remove-press': 'configuring | ignored | {} | []',
		'change-proposed/asked': 'configuring | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked': 'configuring | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'configuring | ignored | {} | []',
		'change-canceled/stale': 'configuring | ignored | {} | []',
		'change-announced': 'configuring | ignored | {} | []',
		'change-announced/stale': 'configuring | ignored | {} | []',
		'change-governed': 'configuring | ignored | {} | []',
		'change-governed/vetoed': 'configuring | ignored | {} | []',
		'change-governed/repeated': 'configuring | ignored | {} | []',
		'change-governed/equal': 'configuring | ignored | {} | []',
		'change-governed/stale': 'configuring | ignored | {} | []',
		'change-governed/failed': 'configuring | ignored | {} | []',
		'change-governed/destroyed': 'configuring | ignored | {} | []',
		'change-reported': 'configuring | ignored | {} | []',
		'change-reported/failed': 'configuring | ignored | {} | []',
		'change-reported/stale': 'configuring | ignored | {} | []',
		'queue-resumed': 'configuring | ignored | {} | []',
		'waiting-change-due': 'configuring | ignored | {} | []',
		'held-write-released': 'configuring | ignored | {} | []',
		'program-value-set':
			'configuring/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'configuring | ignored | {} | []',
		'focused/pointer': 'configuring | ignored | {} | []',
		blurred: 'configuring | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'configuring | ignored | {} | []',
		'popup-opened': 'configuring | ignored | {} | []',
		'popup-closed': 'configuring | ignored | {} | []',
		'popup-closed/escape-key': 'configuring | ignored | {} | []',
		'popup-closed/outside-press': 'configuring | ignored | {} | []',
		'popup-closed/focus-out': 'configuring | ignored | {} | []',
		'field-render-passed': 'configuring | ignored | {} | []',
		'field-render-passed/start': 'configuring | ignored | {} | []',
		'owner-render-passed': 'configuring | ignored | {} | []',
		'owner-render-passed/stale': 'configuring | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/input': {
		'value-input-changed':
			'configuring/input/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'configuring/input | ignored | {} | []',
		'value-input-changed/undefined': 'configuring | accepted | {"owner":{"kind":"self"}} | []',
		'default-value-input-changed': 'configuring/input | ignored | {} | []',
		'disabled-input-changed':
			'configuring/input | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'configuring/input | ignored | {} | []',
		'governor-disabled-changed':
			'configuring/input | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'configuring/input | ignored | {} | []',
		'field-disabled-changed':
			'configuring/input | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'configuring/input | ignored | {} | []',
		'readonly-input-changed':
			'configuring/input | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'configuring/input | ignored | {} | []',
		'id-input-changed': 'configuring/input | ignored | {} | []',
		initialised:
			'ready/input | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"input","answer":{"kind":"settled"}},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'initialised/start':
			'ready/input | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"input","answer":{"kind":"settled"}},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'start-changed': 'configuring/input | ignored | {} | []',
		'start-changed/start': 'configuring/input | ignored | {} | []',
		rendered: 'configuring/input | ignored | {} | []',
		'label-resolved': 'configuring/input | ignored | {} | []',
		'label-resolved/other': 'configuring/input | ignored | {} | []',
		'label-resolved/field': 'configuring/input | ignored | {} | []',
		'label-resolved/none': 'configuring/input | ignored | {} | []',
		'form-value-written':
			'configuring/input/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'configuring/input | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'configuring/input | ignored | {} | []',
		'form-change-registered':
			'configuring/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'configuring/input | ignored | {} | []',
		'change-proposed': 'configuring/input | ignored | {} | []',
		'change-proposed/same': 'configuring/input | ignored | {} | []',
		'change-proposed/same-announced': 'configuring/input | ignored | {} | []',
		'change-proposed/same-reported':
			'configuring/input | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'configuring/input | ignored | {} | []',
		'change-proposed/clear-press': 'configuring/input | ignored | {} | []',
		'change-proposed/escape-key': 'configuring/input | ignored | {} | []',
		'change-proposed/chip-remove-press': 'configuring/input | ignored | {} | []',
		'change-proposed/asked': 'configuring/input | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked': 'configuring/input | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'configuring/input | ignored | {} | []',
		'change-canceled/stale': 'configuring/input | ignored | {} | []',
		'change-announced': 'configuring/input | ignored | {} | []',
		'change-announced/stale': 'configuring/input | ignored | {} | []',
		'change-governed': 'configuring/input | ignored | {} | []',
		'change-governed/vetoed': 'configuring/input | ignored | {} | []',
		'change-governed/repeated': 'configuring/input | ignored | {} | []',
		'change-governed/equal': 'configuring/input | ignored | {} | []',
		'change-governed/stale': 'configuring/input | ignored | {} | []',
		'change-governed/failed': 'configuring/input | ignored | {} | []',
		'change-governed/destroyed': 'configuring/input | ignored | {} | []',
		'change-reported': 'configuring/input | ignored | {} | []',
		'change-reported/failed': 'configuring/input | ignored | {} | []',
		'change-reported/stale': 'configuring/input | ignored | {} | []',
		'queue-resumed': 'configuring/input | ignored | {} | []',
		'waiting-change-due': 'configuring/input | ignored | {} | []',
		'held-write-released': 'configuring/input | ignored | {} | []',
		'program-value-set':
			'configuring/input/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'configuring/input | ignored | {} | []',
		'focused/pointer': 'configuring/input | ignored | {} | []',
		blurred: 'configuring/input | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'configuring/input | ignored | {} | []',
		'popup-opened': 'configuring/input | ignored | {} | []',
		'popup-closed': 'configuring/input | ignored | {} | []',
		'popup-closed/escape-key': 'configuring/input | ignored | {} | []',
		'popup-closed/outside-press': 'configuring/input | ignored | {} | []',
		'popup-closed/focus-out': 'configuring/input | ignored | {} | []',
		'field-render-passed': 'configuring/input | ignored | {} | []',
		'field-render-passed/start': 'configuring/input | ignored | {} | []',
		'owner-render-passed': 'configuring/input | ignored | {} | []',
		'owner-render-passed/stale': 'configuring/input | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/form': {
		'value-input-changed':
			'configuring/input-and-form/awaiting-render | accepted | {"value":true,"initialValue":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'configuring/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'configuring/form | ignored | {} | []',
		'default-value-input-changed': 'configuring/form | ignored | {} | []',
		'disabled-input-changed':
			'configuring/form | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'configuring/form | ignored | {} | []',
		'governor-disabled-changed':
			'configuring/form | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'configuring/form | ignored | {} | []',
		'field-disabled-changed':
			'configuring/form | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'configuring/form | ignored | {} | []',
		'readonly-input-changed':
			'configuring/form | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'configuring/form | ignored | {} | []',
		'id-input-changed': 'configuring/form | ignored | {} | []',
		initialised:
			'ready/form | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"form","listener":"onChange","touchListener":null},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'initialised/start':
			'ready/form | accepted | {"kind":"ready","value":true,"initialValue":true,"formWrite":{"kind":"awaited"},"owner":{"kind":"form","listener":"onChange","touchListener":null},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'start-changed': 'configuring/form | ignored | {} | []',
		'start-changed/start': 'configuring/form | ignored | {} | []',
		rendered: 'configuring/form | ignored | {} | []',
		'label-resolved': 'configuring/form | ignored | {} | []',
		'label-resolved/other': 'configuring/form | ignored | {} | []',
		'label-resolved/field': 'configuring/form | ignored | {} | []',
		'label-resolved/none': 'configuring/form | ignored | {} | []',
		'form-value-written':
			'configuring/form/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'configuring/form | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'configuring/form | ignored | {} | []',
		'form-change-registered': 'configuring/form | accepted | {} | []',
		'form-touch-registered':
			'configuring/form | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed': 'configuring/form | ignored | {} | []',
		'change-proposed/same': 'configuring/form | ignored | {} | []',
		'change-proposed/same-announced': 'configuring/form | ignored | {} | []',
		'change-proposed/same-reported':
			'configuring/form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'configuring/form | ignored | {} | []',
		'change-proposed/clear-press': 'configuring/form | ignored | {} | []',
		'change-proposed/escape-key': 'configuring/form | ignored | {} | []',
		'change-proposed/chip-remove-press': 'configuring/form | ignored | {} | []',
		'change-proposed/asked': 'configuring/form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked': 'configuring/form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'configuring/form | ignored | {} | []',
		'change-canceled/stale': 'configuring/form | ignored | {} | []',
		'change-announced': 'configuring/form | ignored | {} | []',
		'change-announced/stale': 'configuring/form | ignored | {} | []',
		'change-governed': 'configuring/form | ignored | {} | []',
		'change-governed/vetoed': 'configuring/form | ignored | {} | []',
		'change-governed/repeated': 'configuring/form | ignored | {} | []',
		'change-governed/equal': 'configuring/form | ignored | {} | []',
		'change-governed/stale': 'configuring/form | ignored | {} | []',
		'change-governed/failed': 'configuring/form | ignored | {} | []',
		'change-governed/destroyed': 'configuring/form | ignored | {} | []',
		'change-reported': 'configuring/form | ignored | {} | []',
		'change-reported/failed': 'configuring/form | ignored | {} | []',
		'change-reported/stale': 'configuring/form | ignored | {} | []',
		'queue-resumed': 'configuring/form | ignored | {} | []',
		'waiting-change-due': 'configuring/form | ignored | {} | []',
		'held-write-released': 'configuring/form | ignored | {} | []',
		'program-value-set':
			'configuring/form/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'configuring/form | ignored | {} | []',
		'focused/pointer': 'configuring/form | ignored | {} | []',
		blurred: 'configuring/form | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'configuring/form | ignored | {} | []',
		'popup-opened': 'configuring/form | ignored | {} | []',
		'popup-closed': 'configuring/form | ignored | {} | []',
		'popup-closed/escape-key': 'configuring/form | ignored | {} | []',
		'popup-closed/outside-press': 'configuring/form | ignored | {} | []',
		'popup-closed/focus-out': 'configuring/form | ignored | {} | []',
		'field-render-passed': 'configuring/form | ignored | {} | []',
		'field-render-passed/start': 'configuring/form | ignored | {} | []',
		'owner-render-passed': 'configuring/form | ignored | {} | []',
		'owner-render-passed/stale': 'configuring/form | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/input-and-form': {
		'value-input-changed':
			'configuring/input-and-form/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'configuring/input-and-form | ignored | {} | []',
		'value-input-changed/undefined':
			'configuring/form | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'default-value-input-changed': 'configuring/input-and-form | ignored | {} | []',
		'disabled-input-changed':
			'configuring/input-and-form | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'configuring/input-and-form | ignored | {} | []',
		'governor-disabled-changed':
			'configuring/input-and-form | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'configuring/input-and-form | ignored | {} | []',
		'field-disabled-changed':
			'configuring/input-and-form | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'configuring/input-and-form | ignored | {} | []',
		'readonly-input-changed':
			'configuring/input-and-form | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'configuring/input-and-form | ignored | {} | []',
		'id-input-changed': 'configuring/input-and-form | ignored | {} | []',
		initialised:
			'ready/input-and-form | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'initialised/start':
			'ready/input-and-form | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'start-changed': 'configuring/input-and-form | ignored | {} | []',
		'start-changed/start': 'configuring/input-and-form | ignored | {} | []',
		rendered: 'configuring/input-and-form | ignored | {} | []',
		'label-resolved': 'configuring/input-and-form | ignored | {} | []',
		'label-resolved/other': 'configuring/input-and-form | ignored | {} | []',
		'label-resolved/field': 'configuring/input-and-form | ignored | {} | []',
		'label-resolved/none': 'configuring/input-and-form | ignored | {} | []',
		'form-value-written':
			'configuring/input-and-form/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'configuring/input-and-form | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'configuring/input-and-form | ignored | {} | []',
		'form-change-registered': 'configuring/input-and-form | accepted | {} | []',
		'form-touch-registered':
			'configuring/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/same': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/same-announced': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/same-reported':
			'configuring/input-and-form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/clear-press': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/escape-key': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/chip-remove-press': 'configuring/input-and-form | ignored | {} | []',
		'change-proposed/asked':
			'configuring/input-and-form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'configuring/input-and-form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'configuring/input-and-form | ignored | {} | []',
		'change-canceled/stale': 'configuring/input-and-form | ignored | {} | []',
		'change-announced': 'configuring/input-and-form | ignored | {} | []',
		'change-announced/stale': 'configuring/input-and-form | ignored | {} | []',
		'change-governed': 'configuring/input-and-form | ignored | {} | []',
		'change-governed/vetoed': 'configuring/input-and-form | ignored | {} | []',
		'change-governed/repeated': 'configuring/input-and-form | ignored | {} | []',
		'change-governed/equal': 'configuring/input-and-form | ignored | {} | []',
		'change-governed/stale': 'configuring/input-and-form | ignored | {} | []',
		'change-governed/failed': 'configuring/input-and-form | ignored | {} | []',
		'change-governed/destroyed': 'configuring/input-and-form | ignored | {} | []',
		'change-reported': 'configuring/input-and-form | ignored | {} | []',
		'change-reported/failed': 'configuring/input-and-form | ignored | {} | []',
		'change-reported/stale': 'configuring/input-and-form | ignored | {} | []',
		'queue-resumed': 'configuring/input-and-form | ignored | {} | []',
		'waiting-change-due': 'configuring/input-and-form | ignored | {} | []',
		'held-write-released': 'configuring/input-and-form | ignored | {} | []',
		'program-value-set':
			'configuring/input-and-form/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'configuring/input-and-form | ignored | {} | []',
		'focused/pointer': 'configuring/input-and-form | ignored | {} | []',
		blurred: 'configuring/input-and-form | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'configuring/input-and-form | ignored | {} | []',
		'popup-opened': 'configuring/input-and-form | ignored | {} | []',
		'popup-closed': 'configuring/input-and-form | ignored | {} | []',
		'popup-closed/escape-key': 'configuring/input-and-form | ignored | {} | []',
		'popup-closed/outside-press': 'configuring/input-and-form | ignored | {} | []',
		'popup-closed/focus-out': 'configuring/input-and-form | ignored | {} | []',
		'field-render-passed': 'configuring/input-and-form | ignored | {} | []',
		'field-render-passed/start': 'configuring/input-and-form | ignored | {} | []',
		'owner-render-passed': 'configuring/input-and-form | ignored | {} | []',
		'owner-render-passed/stale': 'configuring/input-and-form | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/awaiting-render': {
		'value-input-changed':
			'configuring/input/awaiting-render | accepted | {"value":true,"initialValue":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'configuring/input/awaiting-render | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'configuring/awaiting-render | ignored | {} | []',
		'default-value-input-changed':
			'configuring/awaiting-render | accepted | {"value":true,"initialValue":true} | [{"type":"relay-value","value":true,"source":"written"}]',
		'disabled-input-changed':
			'configuring/awaiting-render | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'configuring/awaiting-render | ignored | {} | []',
		'governor-disabled-changed':
			'configuring/awaiting-render | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'configuring/awaiting-render | ignored | {} | []',
		'field-disabled-changed':
			'configuring/awaiting-render | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'configuring/awaiting-render | ignored | {} | []',
		'readonly-input-changed':
			'configuring/awaiting-render | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'configuring/awaiting-render | ignored | {} | []',
		'id-input-changed': 'configuring/awaiting-render | ignored | {} | []',
		initialised:
			'ready/awaiting-render | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"awaited"},"owner":{"kind":"self"},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"awaiting-render"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'initialised/start':
			'ready/awaiting-render | accepted | {"kind":"ready","value":true,"initialValue":true,"formWrite":{"kind":"awaited"},"owner":{"kind":"self"},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"awaiting-render"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'start-changed': 'configuring/awaiting-render | ignored | {} | []',
		'start-changed/start': 'configuring/awaiting-render | ignored | {} | []',
		rendered: 'configuring/awaiting-render | ignored | {} | []',
		'label-resolved': 'configuring/awaiting-render | ignored | {} | []',
		'label-resolved/other': 'configuring/awaiting-render | ignored | {} | []',
		'label-resolved/field': 'configuring/awaiting-render | ignored | {} | []',
		'label-resolved/none': 'configuring/awaiting-render | ignored | {} | []',
		'form-value-written':
			'configuring/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'configuring/awaiting-render | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'configuring/awaiting-render | ignored | {} | []',
		'form-change-registered':
			'configuring/form/awaiting-render | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/same': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/same-announced': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/same-reported':
			'configuring/awaiting-render | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/clear-press': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/escape-key': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/chip-remove-press': 'configuring/awaiting-render | ignored | {} | []',
		'change-proposed/asked':
			'configuring/awaiting-render | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'configuring/awaiting-render | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'configuring/awaiting-render | ignored | {} | []',
		'change-canceled/stale': 'configuring/awaiting-render | ignored | {} | []',
		'change-announced': 'configuring/awaiting-render | ignored | {} | []',
		'change-announced/stale': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed/vetoed': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed/repeated': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed/equal': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed/stale': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed/failed': 'configuring/awaiting-render | ignored | {} | []',
		'change-governed/destroyed': 'configuring/awaiting-render | ignored | {} | []',
		'change-reported': 'configuring/awaiting-render | ignored | {} | []',
		'change-reported/failed': 'configuring/awaiting-render | ignored | {} | []',
		'change-reported/stale': 'configuring/awaiting-render | ignored | {} | []',
		'queue-resumed': 'configuring/awaiting-render | ignored | {} | []',
		'waiting-change-due': 'configuring/awaiting-render | ignored | {} | []',
		'held-write-released': 'configuring/awaiting-render | ignored | {} | []',
		'program-value-set':
			'configuring/awaiting-render | accepted | {"value":true,"initialValue":true} | [{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'configuring/awaiting-render | ignored | {} | []',
		'focused/pointer': 'configuring/awaiting-render | ignored | {} | []',
		blurred: 'configuring/awaiting-render | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'configuring/awaiting-render | ignored | {} | []',
		'popup-opened': 'configuring/awaiting-render | ignored | {} | []',
		'popup-closed': 'configuring/awaiting-render | ignored | {} | []',
		'popup-closed/escape-key': 'configuring/awaiting-render | ignored | {} | []',
		'popup-closed/outside-press': 'configuring/awaiting-render | ignored | {} | []',
		'popup-closed/focus-out': 'configuring/awaiting-render | ignored | {} | []',
		'field-render-passed':
			'configuring | accepted | {"fieldReport":{"kind":"none"}} | [{"type":"report-field-value","value":false}]',
		'field-render-passed/start':
			'configuring | accepted | {"fieldReport":{"kind":"none"}} | [{"type":"report-field-value","value":false}]',
		'owner-render-passed': 'configuring/awaiting-render | ignored | {} | []',
		'owner-render-passed/stale': 'configuring/awaiting-render | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/form-written': {
		'value-input-changed':
			'configuring/input/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'configuring/input/form-written | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'configuring/form-written | ignored | {} | []',
		'default-value-input-changed':
			'configuring/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'disabled-input-changed':
			'configuring/form-written | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'configuring/form-written | ignored | {} | []',
		'governor-disabled-changed':
			'configuring/form-written | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'configuring/form-written | ignored | {} | []',
		'field-disabled-changed':
			'configuring/form-written | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'configuring/form-written | ignored | {} | []',
		'readonly-input-changed':
			'configuring/form-written | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'configuring/form-written | ignored | {} | []',
		'id-input-changed': 'configuring/form-written | ignored | {} | []',
		initialised:
			'ready/form-written | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"seen"},"owner":{"kind":"self"},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'initialised/start':
			'ready/form-written | accepted | {"kind":"ready","value":false,"initialValue":false,"formWrite":{"kind":"seen"},"owner":{"kind":"self"},"disabledByInput":false,"disabledByForm":false,"disabledByGovernor":false,"disabledByField":false,"readonly":false,"fieldReport":{"kind":"none"},"touched":false,"focus":{"kind":"blurred"},"popup":"closed","pending":{"kind":"none"},"proposals":0,"label":{"kind":"none"}} | []',
		'start-changed': 'configuring/form-written | ignored | {} | []',
		'start-changed/start': 'configuring/form-written | ignored | {} | []',
		rendered: 'configuring/form-written | ignored | {} | []',
		'label-resolved': 'configuring/form-written | ignored | {} | []',
		'label-resolved/other': 'configuring/form-written | ignored | {} | []',
		'label-resolved/field': 'configuring/form-written | ignored | {} | []',
		'label-resolved/none': 'configuring/form-written | ignored | {} | []',
		'form-value-written':
			'configuring/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'configuring/form-written | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'configuring/form-written | ignored | {} | []',
		'form-change-registered':
			'configuring/form/form-written | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'configuring/form-written | ignored | {} | []',
		'change-proposed': 'configuring/form-written | ignored | {} | []',
		'change-proposed/same': 'configuring/form-written | ignored | {} | []',
		'change-proposed/same-announced': 'configuring/form-written | ignored | {} | []',
		'change-proposed/same-reported':
			'configuring/form-written | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'configuring/form-written | ignored | {} | []',
		'change-proposed/clear-press': 'configuring/form-written | ignored | {} | []',
		'change-proposed/escape-key': 'configuring/form-written | ignored | {} | []',
		'change-proposed/chip-remove-press': 'configuring/form-written | ignored | {} | []',
		'change-proposed/asked':
			'configuring/form-written | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'configuring/form-written | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'configuring/form-written | ignored | {} | []',
		'change-canceled/stale': 'configuring/form-written | ignored | {} | []',
		'change-announced': 'configuring/form-written | ignored | {} | []',
		'change-announced/stale': 'configuring/form-written | ignored | {} | []',
		'change-governed': 'configuring/form-written | ignored | {} | []',
		'change-governed/vetoed': 'configuring/form-written | ignored | {} | []',
		'change-governed/repeated': 'configuring/form-written | ignored | {} | []',
		'change-governed/equal': 'configuring/form-written | ignored | {} | []',
		'change-governed/stale': 'configuring/form-written | ignored | {} | []',
		'change-governed/failed': 'configuring/form-written | ignored | {} | []',
		'change-governed/destroyed': 'configuring/form-written | ignored | {} | []',
		'change-reported': 'configuring/form-written | ignored | {} | []',
		'change-reported/failed': 'configuring/form-written | ignored | {} | []',
		'change-reported/stale': 'configuring/form-written | ignored | {} | []',
		'queue-resumed': 'configuring/form-written | ignored | {} | []',
		'waiting-change-due': 'configuring/form-written | ignored | {} | []',
		'held-write-released': 'configuring/form-written | ignored | {} | []',
		'program-value-set':
			'configuring/form-written/awaiting-render | accepted | {"value":true,"initialValue":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'configuring/form-written | ignored | {} | []',
		'focused/pointer': 'configuring/form-written | ignored | {} | []',
		blurred: 'configuring/form-written | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'configuring/form-written | ignored | {} | []',
		'popup-opened': 'configuring/form-written | ignored | {} | []',
		'popup-closed': 'configuring/form-written | ignored | {} | []',
		'popup-closed/escape-key': 'configuring/form-written | ignored | {} | []',
		'popup-closed/outside-press': 'configuring/form-written | ignored | {} | []',
		'popup-closed/focus-out': 'configuring/form-written | ignored | {} | []',
		'field-render-passed': 'configuring/form-written | ignored | {} | []',
		'field-render-passed/start': 'configuring/form-written | ignored | {} | []',
		'owner-render-passed': 'configuring/form-written | ignored | {} | []',
		'owner-render-passed/stale': 'configuring/form-written | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	ready: {
		'value-input-changed':
			'ready/input/awaiting-render | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'ready/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready | ignored | {} | []',
		'default-value-input-changed': 'ready | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready | ignored | {} | []',
		'id-input-changed': 'ready | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready | ignored | {} | []',
		'initialised/start': 'ready | ignored | {} | []',
		'start-changed': 'ready | ignored | {} | []',
		'start-changed/start': 'ready | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready | ignored | {} | []',
		'label-resolved/none': 'ready | ignored | {} | []',
		'form-value-written':
			'ready/form-written/awaiting-render | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready | ignored | {} | []',
		'form-change-registered':
			'ready/form | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready | ignored | {} | []',
		'change-proposed':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported': 'ready | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready | ignored | {} | []',
		'change-canceled/stale': 'ready | ignored | {} | []',
		'change-announced': 'ready | ignored | {} | []',
		'change-announced/stale': 'ready | ignored | {} | []',
		'change-governed': 'ready | ignored | {} | []',
		'change-governed/vetoed': 'ready | ignored | {} | []',
		'change-governed/repeated': 'ready | ignored | {} | []',
		'change-governed/equal': 'ready | ignored | {} | []',
		'change-governed/stale': 'ready | ignored | {} | []',
		'change-governed/failed': 'ready | ignored | {} | []',
		'change-governed/destroyed': 'ready | ignored | {} | []',
		'change-reported': 'ready | ignored | {} | []',
		'change-reported/failed': 'ready | ignored | {} | []',
		'change-reported/stale': 'ready | ignored | {} | []',
		'queue-resumed': 'ready | ignored | {} | []',
		'waiting-change-due': 'ready | ignored | {} | []',
		'held-write-released': 'ready | ignored | {} | []',
		'program-value-set':
			'ready/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready | ignored | {} | []',
		'popup-opened': 'ready/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready | ignored | {} | []',
		'popup-closed/escape-key': 'ready | ignored | {} | []',
		'popup-closed/outside-press': 'ready | ignored | {} | []',
		'popup-closed/focus-out': 'ready | ignored | {} | []',
		'field-render-passed': 'ready | ignored | {} | []',
		'field-render-passed/start': 'ready | ignored | {} | []',
		'owner-render-passed': 'ready | ignored | {} | []',
		'owner-render-passed/stale': 'ready | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/awaiting-render': {
		'value-input-changed':
			'ready/input/awaiting-render | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/awaiting-render | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/awaiting-render | ignored | {} | []',
		'default-value-input-changed': 'ready/awaiting-render | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/awaiting-render | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/awaiting-render | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/awaiting-render | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/awaiting-render | ignored | {} | []',
		'id-input-changed': 'ready/awaiting-render | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/awaiting-render | ignored | {} | []',
		'initialised/start': 'ready/awaiting-render | ignored | {} | []',
		'start-changed': 'ready/awaiting-render | ignored | {} | []',
		'start-changed/start': 'ready/awaiting-render | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/awaiting-render | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/awaiting-render | ignored | {} | []',
		'label-resolved/none': 'ready/awaiting-render | ignored | {} | []',
		'form-value-written':
			'ready/form-written/awaiting-render | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/awaiting-render | ignored | {} | []',
		'form-change-registered':
			'ready/form/awaiting-render | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/awaiting-render | ignored | {} | []',
		'change-proposed':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/awaiting-render | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/awaiting-render | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked':
			'ready/awaiting-render | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/awaiting-render | ignored | {} | []',
		'change-canceled/stale': 'ready/awaiting-render | ignored | {} | []',
		'change-announced': 'ready/awaiting-render | ignored | {} | []',
		'change-announced/stale': 'ready/awaiting-render | ignored | {} | []',
		'change-governed': 'ready/awaiting-render | ignored | {} | []',
		'change-governed/vetoed': 'ready/awaiting-render | ignored | {} | []',
		'change-governed/repeated': 'ready/awaiting-render | ignored | {} | []',
		'change-governed/equal': 'ready/awaiting-render | ignored | {} | []',
		'change-governed/stale': 'ready/awaiting-render | ignored | {} | []',
		'change-governed/failed': 'ready/awaiting-render | ignored | {} | []',
		'change-governed/destroyed': 'ready/awaiting-render | ignored | {} | []',
		'change-reported': 'ready/awaiting-render | ignored | {} | []',
		'change-reported/failed': 'ready/awaiting-render | ignored | {} | []',
		'change-reported/stale': 'ready/awaiting-render | ignored | {} | []',
		'queue-resumed': 'ready/awaiting-render | ignored | {} | []',
		'waiting-change-due': 'ready/awaiting-render | ignored | {} | []',
		'held-write-released': 'ready/awaiting-render | ignored | {} | []',
		'program-value-set':
			'ready/awaiting-render | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/awaiting-render | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/awaiting-render | ignored | {} | []',
		'popup-opened': 'ready/awaiting-render/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/awaiting-render | ignored | {} | []',
		'popup-closed/escape-key': 'ready/awaiting-render | ignored | {} | []',
		'popup-closed/outside-press': 'ready/awaiting-render | ignored | {} | []',
		'popup-closed/focus-out': 'ready/awaiting-render | ignored | {} | []',
		'field-render-passed':
			'ready | accepted | {"fieldReport":{"kind":"none"}} | [{"type":"report-field-value","value":false}]',
		'field-render-passed/start':
			'ready | accepted | {"fieldReport":{"kind":"none"}} | [{"type":"report-field-value","value":false}]',
		'owner-render-passed': 'ready/awaiting-render | ignored | {} | []',
		'owner-render-passed/stale': 'ready/awaiting-render | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form-written': {
		'value-input-changed':
			'ready/input/form-written/awaiting-render | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/form-written | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/form-written | ignored | {} | []',
		'default-value-input-changed': 'ready/form-written | ignored | {} | []',
		'disabled-input-changed':
			'ready/form-written/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/form-written | ignored | {} | []',
		'governor-disabled-changed':
			'ready/form-written/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/form-written | ignored | {} | []',
		'field-disabled-changed':
			'ready/form-written/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/form-written | ignored | {} | []',
		'readonly-input-changed':
			'ready/form-written/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form-written | ignored | {} | []',
		'id-input-changed': 'ready/form-written | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form-written | ignored | {} | []',
		'initialised/start': 'ready/form-written | ignored | {} | []',
		'start-changed': 'ready/form-written | ignored | {} | []',
		'start-changed/start': 'ready/form-written | ignored | {} | []',
		rendered: 'ready/form-written | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form-written/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form-written/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form-written | ignored | {} | []',
		'label-resolved/none': 'ready/form-written | ignored | {} | []',
		'form-value-written':
			'ready/form-written/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/form-written/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/form-written | ignored | {} | []',
		'form-change-registered':
			'ready/form/form-written | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/form-written | ignored | {} | []',
		'change-proposed':
			'ready/form-written/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/form-written | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/form-written/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/form-written | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/form-written/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/form-written/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/form-written/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/form-written/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/form-written/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/form-written | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/form-written | ignored | {} | []',
		'change-canceled/stale': 'ready/form-written | ignored | {} | []',
		'change-announced': 'ready/form-written | ignored | {} | []',
		'change-announced/stale': 'ready/form-written | ignored | {} | []',
		'change-governed': 'ready/form-written | ignored | {} | []',
		'change-governed/vetoed': 'ready/form-written | ignored | {} | []',
		'change-governed/repeated': 'ready/form-written | ignored | {} | []',
		'change-governed/equal': 'ready/form-written | ignored | {} | []',
		'change-governed/stale': 'ready/form-written | ignored | {} | []',
		'change-governed/failed': 'ready/form-written | ignored | {} | []',
		'change-governed/destroyed': 'ready/form-written | ignored | {} | []',
		'change-reported': 'ready/form-written | ignored | {} | []',
		'change-reported/failed': 'ready/form-written | ignored | {} | []',
		'change-reported/stale': 'ready/form-written | ignored | {} | []',
		'queue-resumed': 'ready/form-written | ignored | {} | []',
		'waiting-change-due': 'ready/form-written | ignored | {} | []',
		'held-write-released': 'ready/form-written | ignored | {} | []',
		'program-value-set':
			'ready/form-written/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form-written/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form-written/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form-written | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form-written | ignored | {} | []',
		'popup-opened': 'ready/form-written/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form-written | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form-written | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form-written | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form-written | ignored | {} | []',
		'field-render-passed': 'ready/form-written | ignored | {} | []',
		'field-render-passed/start': 'ready/form-written | ignored | {} | []',
		'owner-render-passed': 'ready/form-written | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form-written | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input': {
		'value-input-changed':
			'ready/input/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'ready/input | ignored | {} | []',
		'value-input-changed/undefined': 'ready | accepted | {"owner":{"kind":"self"}} | []',
		'default-value-input-changed': 'ready/input | ignored | {} | []',
		'disabled-input-changed':
			'ready/input/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input | ignored | {} | []',
		'field-disabled-changed':
			'ready/input/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input | ignored | {} | []',
		'readonly-input-changed':
			'ready/input/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input | ignored | {} | []',
		'id-input-changed': 'ready/input | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input | ignored | {} | []',
		'initialised/start': 'ready/input | ignored | {} | []',
		'start-changed': 'ready/input | ignored | {} | []',
		'start-changed/start': 'ready/input | ignored | {} | []',
		rendered: 'ready/input | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input | ignored | {} | []',
		'label-resolved/none': 'ready/input | ignored | {} | []',
		'form-value-written':
			'ready/input/form-written/awaiting-render | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input | ignored | {} | []',
		'form-change-registered':
			'ready/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/input | ignored | {} | []',
		'change-proposed':
			'ready/input/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/input | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/input/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported': 'ready/input | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/input/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/input/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/input/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/input/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/input/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/input | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/input | ignored | {} | []',
		'change-canceled/stale': 'ready/input | ignored | {} | []',
		'change-announced': 'ready/input | ignored | {} | []',
		'change-announced/stale': 'ready/input | ignored | {} | []',
		'change-governed': 'ready/input | ignored | {} | []',
		'change-governed/vetoed': 'ready/input | ignored | {} | []',
		'change-governed/repeated': 'ready/input | ignored | {} | []',
		'change-governed/equal': 'ready/input | ignored | {} | []',
		'change-governed/stale': 'ready/input | ignored | {} | []',
		'change-governed/failed': 'ready/input | ignored | {} | []',
		'change-governed/destroyed': 'ready/input | ignored | {} | []',
		'change-reported': 'ready/input | ignored | {} | []',
		'change-reported/failed': 'ready/input | ignored | {} | []',
		'change-reported/stale': 'ready/input | ignored | {} | []',
		'queue-resumed': 'ready/input | ignored | {} | []',
		'waiting-change-due': 'ready/input | ignored | {} | []',
		'held-write-released': 'ready/input | ignored | {} | []',
		'program-value-set':
			'ready/input/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/input/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input | ignored | {} | []',
		'popup-opened': 'ready/input/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input | ignored | {} | []',
		'field-render-passed': 'ready/input | ignored | {} | []',
		'field-render-passed/start': 'ready/input | ignored | {} | []',
		'owner-render-passed': 'ready/input | ignored | {} | []',
		'owner-render-passed/stale': 'ready/input | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form': {
		'value-input-changed':
			'ready/input-and-form/awaiting-render | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'ready/form | ignored | {} | []',
		'default-value-input-changed': 'ready/form | ignored | {} | []',
		'disabled-input-changed':
			'ready/form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/form | ignored | {} | []',
		'governor-disabled-changed':
			'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/form | ignored | {} | []',
		'field-disabled-changed':
			'ready/form/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/form | ignored | {} | []',
		'readonly-input-changed':
			'ready/form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form | ignored | {} | []',
		'id-input-changed': 'ready/form | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form | ignored | {} | []',
		'initialised/start': 'ready/form | ignored | {} | []',
		'start-changed': 'ready/form | ignored | {} | []',
		'start-changed/start': 'ready/form | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/form | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form | ignored | {} | []',
		'label-resolved/none': 'ready/form | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/awaiting-render | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/form | ignored | {} | []',
		'form-change-registered': 'ready/form | accepted | {} | []',
		'form-touch-registered':
			'ready/form | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/form | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/form/reporting/equal | accepted | {"pending":{"kind":"reporting","id":1,"value":false,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[]},"proposals":1} | [{"type":"report-change","id":1,"listener":"onChange","value":false}]',
		'change-proposed/item-press':
			'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/form/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/form | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/form | ignored | {} | []',
		'change-canceled/stale': 'ready/form | ignored | {} | []',
		'change-announced': 'ready/form | ignored | {} | []',
		'change-announced/stale': 'ready/form | ignored | {} | []',
		'change-governed': 'ready/form | ignored | {} | []',
		'change-governed/vetoed': 'ready/form | ignored | {} | []',
		'change-governed/repeated': 'ready/form | ignored | {} | []',
		'change-governed/equal': 'ready/form | ignored | {} | []',
		'change-governed/stale': 'ready/form | ignored | {} | []',
		'change-governed/failed': 'ready/form | ignored | {} | []',
		'change-governed/destroyed': 'ready/form | ignored | {} | []',
		'change-reported': 'ready/form | ignored | {} | []',
		'change-reported/failed': 'ready/form | ignored | {} | []',
		'change-reported/stale': 'ready/form | ignored | {} | []',
		'queue-resumed': 'ready/form | ignored | {} | []',
		'waiting-change-due': 'ready/form | ignored | {} | []',
		'held-write-released': 'ready/form | ignored | {} | []',
		'program-value-set':
			'ready/form/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form | ignored | {} | []',
		'popup-opened': 'ready/form/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form | ignored | {} | []',
		'field-render-passed': 'ready/form | ignored | {} | []',
		'field-render-passed/start': 'ready/form | ignored | {} | []',
		'owner-render-passed': 'ready/form | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input-and-form': {
		'value-input-changed':
			'ready/input-and-form/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'ready/input-and-form | ignored | {} | []',
		'value-input-changed/undefined':
			'ready/form | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'default-value-input-changed': 'ready/input-and-form | ignored | {} | []',
		'disabled-input-changed':
			'ready/input-and-form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input-and-form | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input-and-form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input-and-form | ignored | {} | []',
		'field-disabled-changed':
			'ready/input-and-form/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input-and-form | ignored | {} | []',
		'readonly-input-changed':
			'ready/input-and-form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input-and-form | ignored | {} | []',
		'id-input-changed': 'ready/input-and-form | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input-and-form | ignored | {} | []',
		'initialised/start': 'ready/input-and-form | ignored | {} | []',
		'start-changed': 'ready/input-and-form | ignored | {} | []',
		'start-changed/start': 'ready/input-and-form | ignored | {} | []',
		rendered: 'ready/input-and-form | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input-and-form | ignored | {} | []',
		'label-resolved/none': 'ready/input-and-form | ignored | {} | []',
		'form-value-written':
			'ready/input-and-form/form-written/awaiting-render | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input-and-form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input-and-form | ignored | {} | []',
		'form-change-registered': 'ready/input-and-form | accepted | {} | []',
		'form-touch-registered':
			'ready/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/input-and-form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/input-and-form | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/input-and-form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/input-and-form/reporting/equal | accepted | {"pending":{"kind":"reporting","id":1,"value":false,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[]},"proposals":1} | [{"type":"report-change","id":1,"listener":"onChange","value":false}]',
		'change-proposed/item-press':
			'ready/input-and-form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/input-and-form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/input-and-form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/input-and-form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/input-and-form/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked':
			'ready/input-and-form | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/input-and-form | ignored | {} | []',
		'change-canceled/stale': 'ready/input-and-form | ignored | {} | []',
		'change-announced': 'ready/input-and-form | ignored | {} | []',
		'change-announced/stale': 'ready/input-and-form | ignored | {} | []',
		'change-governed': 'ready/input-and-form | ignored | {} | []',
		'change-governed/vetoed': 'ready/input-and-form | ignored | {} | []',
		'change-governed/repeated': 'ready/input-and-form | ignored | {} | []',
		'change-governed/equal': 'ready/input-and-form | ignored | {} | []',
		'change-governed/stale': 'ready/input-and-form | ignored | {} | []',
		'change-governed/failed': 'ready/input-and-form | ignored | {} | []',
		'change-governed/destroyed': 'ready/input-and-form | ignored | {} | []',
		'change-reported': 'ready/input-and-form | ignored | {} | []',
		'change-reported/failed': 'ready/input-and-form | ignored | {} | []',
		'change-reported/stale': 'ready/input-and-form | ignored | {} | []',
		'queue-resumed': 'ready/input-and-form | ignored | {} | []',
		'waiting-change-due': 'ready/input-and-form | ignored | {} | []',
		'held-write-released': 'ready/input-and-form | ignored | {} | []',
		'program-value-set':
			'ready/input-and-form/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input-and-form | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input-and-form | ignored | {} | []',
		'popup-opened': 'ready/input-and-form/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input-and-form | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input-and-form | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input-and-form | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input-and-form | ignored | {} | []',
		'field-render-passed': 'ready/input-and-form | ignored | {} | []',
		'field-render-passed/start': 'ready/input-and-form | ignored | {} | []',
		'owner-render-passed': 'ready/input-and-form | ignored | {} | []',
		'owner-render-passed/stale': 'ready/input-and-form | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/disabled': {
		'value-input-changed':
			'ready/input/disabled | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/disabled | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/disabled | ignored | {} | []',
		'default-value-input-changed': 'ready/disabled | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled | ignored | {} | []',
		'disabled-input-changed/off':
			'ready | accepted | {"disabledByInput":false} | [{"type":"relay-disabled","disabled":false},{"type":"report-field-disabled","disabled":false}]',
		'governor-disabled-changed': 'ready/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/disabled | ignored | {} | []',
		'field-disabled-changed': 'ready/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/disabled | ignored | {} | []',
		'readonly-input-changed':
			'ready/disabled | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/disabled | ignored | {} | []',
		'id-input-changed': 'ready/disabled | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/disabled | ignored | {} | []',
		'initialised/start': 'ready/disabled | ignored | {} | []',
		'start-changed': 'ready/disabled | ignored | {} | []',
		'start-changed/start': 'ready/disabled | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/disabled | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/disabled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/disabled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/disabled | ignored | {} | []',
		'label-resolved/none': 'ready/disabled | ignored | {} | []',
		'form-value-written':
			'ready/form-written/disabled | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed': 'ready/disabled | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/disabled | ignored | {} | []',
		'form-change-registered':
			'ready/form/disabled | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/disabled | ignored | {} | []',
		'change-proposed': 'ready/disabled | ignored | {} | []',
		'change-proposed/same': 'ready/disabled | ignored | {} | []',
		'change-proposed/same-announced': 'ready/disabled | ignored | {} | []',
		'change-proposed/same-reported': 'ready/disabled | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/disabled | ignored | {} | []',
		'change-proposed/clear-press': 'ready/disabled | ignored | {} | []',
		'change-proposed/escape-key': 'ready/disabled | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/disabled | ignored | {} | []',
		'change-proposed/asked': 'ready/disabled | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked': 'ready/disabled | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/disabled | ignored | {} | []',
		'change-canceled/stale': 'ready/disabled | ignored | {} | []',
		'change-announced': 'ready/disabled | ignored | {} | []',
		'change-announced/stale': 'ready/disabled | ignored | {} | []',
		'change-governed': 'ready/disabled | ignored | {} | []',
		'change-governed/vetoed': 'ready/disabled | ignored | {} | []',
		'change-governed/repeated': 'ready/disabled | ignored | {} | []',
		'change-governed/equal': 'ready/disabled | ignored | {} | []',
		'change-governed/stale': 'ready/disabled | ignored | {} | []',
		'change-governed/failed': 'ready/disabled | ignored | {} | []',
		'change-governed/destroyed': 'ready/disabled | ignored | {} | []',
		'change-reported': 'ready/disabled | ignored | {} | []',
		'change-reported/failed': 'ready/disabled | ignored | {} | []',
		'change-reported/stale': 'ready/disabled | ignored | {} | []',
		'queue-resumed': 'ready/disabled | ignored | {} | []',
		'waiting-change-due': 'ready/disabled | ignored | {} | []',
		'held-write-released': 'ready/disabled | ignored | {} | []',
		'program-value-set':
			'ready/disabled | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/disabled | ignored | {} | []',
		'focused/pointer': 'ready/disabled | ignored | {} | []',
		blurred: 'ready/disabled | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/disabled | ignored | {} | []',
		'popup-opened': 'ready/disabled/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/disabled | ignored | {} | []',
		'popup-closed/escape-key': 'ready/disabled | ignored | {} | []',
		'popup-closed/outside-press': 'ready/disabled | ignored | {} | []',
		'popup-closed/focus-out': 'ready/disabled | ignored | {} | []',
		'field-render-passed': 'ready/disabled | ignored | {} | []',
		'field-render-passed/start': 'ready/disabled | ignored | {} | []',
		'owner-render-passed': 'ready/disabled | ignored | {} | []',
		'owner-render-passed/stale': 'ready/disabled | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/readonly': {
		'value-input-changed':
			'ready/input/readonly | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/readonly | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/readonly | ignored | {} | []',
		'default-value-input-changed': 'ready/readonly | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/readonly | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/readonly | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/readonly | ignored | {} | []',
		'readonly-input-changed': 'ready/readonly | ignored | {} | []',
		'readonly-input-changed/off':
			'ready | accepted | {"readonly":false} | [{"type":"relay-readonly","readonly":false}]',
		'id-input-changed': 'ready/readonly | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/readonly | ignored | {} | []',
		'initialised/start': 'ready/readonly | ignored | {} | []',
		'start-changed': 'ready/readonly | ignored | {} | []',
		'start-changed/start': 'ready/readonly | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/readonly | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/readonly | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/readonly | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/readonly | ignored | {} | []',
		'label-resolved/none': 'ready/readonly | ignored | {} | []',
		'form-value-written':
			'ready/form-written/readonly | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/readonly | ignored | {} | []',
		'form-change-registered':
			'ready/form/readonly | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/readonly | ignored | {} | []',
		'change-proposed': 'ready/readonly | ignored | {} | []',
		'change-proposed/same': 'ready/readonly | ignored | {} | []',
		'change-proposed/same-announced': 'ready/readonly | ignored | {} | []',
		'change-proposed/same-reported': 'ready/readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/readonly | ignored | {} | []',
		'change-proposed/clear-press': 'ready/readonly | ignored | {} | []',
		'change-proposed/escape-key': 'ready/readonly | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/readonly | ignored | {} | []',
		'change-proposed/asked': 'ready/readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked': 'ready/readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/readonly | ignored | {} | []',
		'change-canceled/stale': 'ready/readonly | ignored | {} | []',
		'change-announced': 'ready/readonly | ignored | {} | []',
		'change-announced/stale': 'ready/readonly | ignored | {} | []',
		'change-governed': 'ready/readonly | ignored | {} | []',
		'change-governed/vetoed': 'ready/readonly | ignored | {} | []',
		'change-governed/repeated': 'ready/readonly | ignored | {} | []',
		'change-governed/equal': 'ready/readonly | ignored | {} | []',
		'change-governed/stale': 'ready/readonly | ignored | {} | []',
		'change-governed/failed': 'ready/readonly | ignored | {} | []',
		'change-governed/destroyed': 'ready/readonly | ignored | {} | []',
		'change-reported': 'ready/readonly | ignored | {} | []',
		'change-reported/failed': 'ready/readonly | ignored | {} | []',
		'change-reported/stale': 'ready/readonly | ignored | {} | []',
		'queue-resumed': 'ready/readonly | ignored | {} | []',
		'waiting-change-due': 'ready/readonly | ignored | {} | []',
		'held-write-released': 'ready/readonly | ignored | {} | []',
		'program-value-set':
			'ready/readonly | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/readonly | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/readonly | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/readonly | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/readonly | ignored | {} | []',
		'popup-opened': 'ready/readonly/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/readonly | ignored | {} | []',
		'popup-closed/escape-key': 'ready/readonly | ignored | {} | []',
		'popup-closed/outside-press': 'ready/readonly | ignored | {} | []',
		'popup-closed/focus-out': 'ready/readonly | ignored | {} | []',
		'field-render-passed': 'ready/readonly | ignored | {} | []',
		'field-render-passed/start': 'ready/readonly | ignored | {} | []',
		'owner-render-passed': 'ready/readonly | ignored | {} | []',
		'owner-render-passed/stale': 'ready/readonly | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/focused': {
		'value-input-changed':
			'ready/input/focused | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/focused | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/focused | ignored | {} | []',
		'default-value-input-changed': 'ready/focused | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/focused | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/focused | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/focused | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/focused | ignored | {} | []',
		'id-input-changed': 'ready/focused | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/focused | ignored | {} | []',
		'initialised/start': 'ready/focused | ignored | {} | []',
		'start-changed': 'ready/focused | ignored | {} | []',
		'start-changed/start': 'ready/focused | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/focused | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/focused | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/focused | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/focused | ignored | {} | []',
		'label-resolved/none': 'ready/focused | ignored | {} | []',
		'form-value-written':
			'ready/form-written/focused | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/focused | ignored | {} | []',
		'form-change-registered':
			'ready/form/focused | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/focused | ignored | {} | []',
		'change-proposed':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/focused | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported': 'ready/focused | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/focused | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/focused | ignored | {} | []',
		'change-canceled/stale': 'ready/focused | ignored | {} | []',
		'change-announced': 'ready/focused | ignored | {} | []',
		'change-announced/stale': 'ready/focused | ignored | {} | []',
		'change-governed': 'ready/focused | ignored | {} | []',
		'change-governed/vetoed': 'ready/focused | ignored | {} | []',
		'change-governed/repeated': 'ready/focused | ignored | {} | []',
		'change-governed/equal': 'ready/focused | ignored | {} | []',
		'change-governed/stale': 'ready/focused | ignored | {} | []',
		'change-governed/failed': 'ready/focused | ignored | {} | []',
		'change-governed/destroyed': 'ready/focused | ignored | {} | []',
		'change-reported': 'ready/focused | ignored | {} | []',
		'change-reported/failed': 'ready/focused | ignored | {} | []',
		'change-reported/stale': 'ready/focused | ignored | {} | []',
		'queue-resumed': 'ready/focused | ignored | {} | []',
		'waiting-change-due': 'ready/focused | ignored | {} | []',
		'held-write-released': 'ready/focused | ignored | {} | []',
		'program-value-set':
			'ready/focused | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred:
			'ready | accepted | {"touched":true,"focus":{"kind":"blurred"}} | [{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'focus-lost': 'ready | accepted | {"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"}]',
		'popup-opened': 'ready/focused/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/focused | ignored | {} | []',
		'popup-closed/escape-key': 'ready/focused | ignored | {} | []',
		'popup-closed/outside-press': 'ready/focused | ignored | {} | []',
		'popup-closed/focus-out': 'ready/focused | ignored | {} | []',
		'field-render-passed': 'ready/focused | ignored | {} | []',
		'field-render-passed/start': 'ready/focused | ignored | {} | []',
		'owner-render-passed': 'ready/focused | ignored | {} | []',
		'owner-render-passed/stale': 'ready/focused | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form/focused': {
		'value-input-changed':
			'ready/input-and-form/focused | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form/focused | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'value-input-changed/undefined': 'ready/form/focused | ignored | {} | []',
		'default-value-input-changed': 'ready/form/focused | ignored | {} | []',
		'disabled-input-changed':
			'ready/form/disabled | accepted | {"disabledByInput":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/form/focused | ignored | {} | []',
		'governor-disabled-changed':
			'ready/form/disabled/governor | accepted | {"disabledByGovernor":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/form/focused | ignored | {} | []',
		'field-disabled-changed':
			'ready/form/disabled/field | accepted | {"disabledByField":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/form/focused | ignored | {} | []',
		'readonly-input-changed':
			'ready/form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form/focused | ignored | {} | []',
		'id-input-changed': 'ready/form/focused | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/focused | ignored | {} | []',
		'initialised/start': 'ready/form/focused | ignored | {} | []',
		'start-changed': 'ready/form/focused | ignored | {} | []',
		'start-changed/start': 'ready/form/focused | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/form/focused | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/focused | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/focused | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/focused | ignored | {} | []',
		'label-resolved/none': 'ready/form/focused | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/focused | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/form/disabled | accepted | {"disabledByForm":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/form/focused | ignored | {} | []',
		'form-change-registered': 'ready/form/focused | accepted | {} | []',
		'form-touch-registered': 'ready/form/focused | accepted | {} | []',
		'change-proposed':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/form/focused | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/form/focused | accepted | {"pending":{"kind":"reporting","id":1,"value":false,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[]},"proposals":1} | [{"type":"report-change","id":1,"listener":"onChange","value":false}]',
		'change-proposed/item-press':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/form/focused | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/form/focused | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/form/focused | ignored | {} | []',
		'change-canceled/stale': 'ready/form/focused | ignored | {} | []',
		'change-announced': 'ready/form/focused | ignored | {} | []',
		'change-announced/stale': 'ready/form/focused | ignored | {} | []',
		'change-governed': 'ready/form/focused | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/focused | ignored | {} | []',
		'change-governed/repeated': 'ready/form/focused | ignored | {} | []',
		'change-governed/equal': 'ready/form/focused | ignored | {} | []',
		'change-governed/stale': 'ready/form/focused | ignored | {} | []',
		'change-governed/failed': 'ready/form/focused | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/focused | ignored | {} | []',
		'change-reported': 'ready/form/focused | ignored | {} | []',
		'change-reported/failed': 'ready/form/focused | ignored | {} | []',
		'change-reported/stale': 'ready/form/focused | ignored | {} | []',
		'queue-resumed': 'ready/form/focused | ignored | {} | []',
		'waiting-change-due': 'ready/form/focused | ignored | {} | []',
		'held-write-released': 'ready/form/focused | ignored | {} | []',
		'program-value-set':
			'ready/form/focused | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form/focused | accepted | {} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred:
			'ready/form | accepted | {"touched":true,"focus":{"kind":"blurred"}} | [{"type":"report-touched","listener":"onTouched"},{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form | accepted | {"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"}]',
		'popup-opened': 'ready/form/focused/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/focused | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/focused | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/focused | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/focused | ignored | {} | []',
		'field-render-passed': 'ready/form/focused | ignored | {} | []',
		'field-render-passed/start': 'ready/form/focused | ignored | {} | []',
		'owner-render-passed': 'ready/form/focused | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/focused | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/popup-open': {
		'value-input-changed':
			'ready/input/awaiting-render/popup-open | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/popup-open | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/popup-open | ignored | {} | []',
		'default-value-input-changed': 'ready/popup-open | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled/popup-open | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/popup-open | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor/popup-open | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/popup-open | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field/popup-open | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/popup-open | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly/popup-open | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/popup-open | ignored | {} | []',
		'id-input-changed': 'ready/popup-open | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/popup-open | ignored | {} | []',
		'initialised/start': 'ready/popup-open | ignored | {} | []',
		'start-changed': 'ready/popup-open | ignored | {} | []',
		'start-changed/start': 'ready/popup-open | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/popup-open | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled/popup-open | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled/popup-open | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/popup-open | ignored | {} | []',
		'label-resolved/none': 'ready/popup-open | ignored | {} | []',
		'form-value-written':
			'ready/form-written/awaiting-render/popup-open | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled/popup-open | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/popup-open | ignored | {} | []',
		'form-change-registered':
			'ready/form/popup-open | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/popup-open | ignored | {} | []',
		'change-proposed':
			'ready/announcing/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/popup-open | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/announcing/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/popup-open | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/announcing/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/announcing/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/announcing/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/announcing/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/announcing/asked/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/popup-open | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/popup-open | ignored | {} | []',
		'change-canceled/stale': 'ready/popup-open | ignored | {} | []',
		'change-announced': 'ready/popup-open | ignored | {} | []',
		'change-announced/stale': 'ready/popup-open | ignored | {} | []',
		'change-governed': 'ready/popup-open | ignored | {} | []',
		'change-governed/vetoed': 'ready/popup-open | ignored | {} | []',
		'change-governed/repeated': 'ready/popup-open | ignored | {} | []',
		'change-governed/equal': 'ready/popup-open | ignored | {} | []',
		'change-governed/stale': 'ready/popup-open | ignored | {} | []',
		'change-governed/failed': 'ready/popup-open | ignored | {} | []',
		'change-governed/destroyed': 'ready/popup-open | ignored | {} | []',
		'change-reported': 'ready/popup-open | ignored | {} | []',
		'change-reported/failed': 'ready/popup-open | ignored | {} | []',
		'change-reported/stale': 'ready/popup-open | ignored | {} | []',
		'queue-resumed': 'ready/popup-open | ignored | {} | []',
		'waiting-change-due': 'ready/popup-open | ignored | {} | []',
		'held-write-released': 'ready/popup-open | ignored | {} | []',
		'program-value-set':
			'ready/awaiting-render/popup-open | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused/popup-open | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused/popup-open | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/popup-open | ignored | {} | []',
		'focus-lost': 'ready/popup-open | ignored | {} | []',
		'popup-opened': 'ready/popup-open | ignored | {} | []',
		'popup-closed': 'ready | accepted | {"popup":"closed"} | []',
		'popup-closed/escape-key': 'ready | accepted | {"popup":"closed"} | []',
		'popup-closed/outside-press':
			'ready | accepted | {"touched":true,"popup":"closed"} | [{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'popup-closed/focus-out':
			'ready | accepted | {"touched":true,"popup":"closed"} | [{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'field-render-passed': 'ready/popup-open | ignored | {} | []',
		'field-render-passed/start': 'ready/popup-open | ignored | {} | []',
		'owner-render-passed': 'ready/popup-open | ignored | {} | []',
		'owner-render-passed/stale': 'ready/popup-open | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/focused/popup-open': {
		'value-input-changed':
			'ready/input/focused/popup-open | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/focused/popup-open | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/focused/popup-open | ignored | {} | []',
		'default-value-input-changed': 'ready/focused/popup-open | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled/popup-open | accepted | {"disabledByInput":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/focused/popup-open | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor/popup-open | accepted | {"disabledByGovernor":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/focused/popup-open | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field/popup-open | accepted | {"disabledByField":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/focused/popup-open | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly/popup-open | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/focused/popup-open | ignored | {} | []',
		'id-input-changed': 'ready/focused/popup-open | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/focused/popup-open | ignored | {} | []',
		'initialised/start': 'ready/focused/popup-open | ignored | {} | []',
		'start-changed': 'ready/focused/popup-open | ignored | {} | []',
		'start-changed/start': 'ready/focused/popup-open | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/focused/popup-open | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/focused/popup-open | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/focused/popup-open | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/focused/popup-open | ignored | {} | []',
		'label-resolved/none': 'ready/focused/popup-open | ignored | {} | []',
		'form-value-written':
			'ready/form-written/focused/popup-open | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled/popup-open | accepted | {"disabledByForm":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/focused/popup-open | ignored | {} | []',
		'form-change-registered':
			'ready/form/focused/popup-open | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/focused/popup-open | ignored | {} | []',
		'change-proposed':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/focused/popup-open | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/focused/popup-open | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked':
			'ready/focused/popup-open | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/focused/popup-open | ignored | {} | []',
		'change-canceled/stale': 'ready/focused/popup-open | ignored | {} | []',
		'change-announced': 'ready/focused/popup-open | ignored | {} | []',
		'change-announced/stale': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed/vetoed': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed/repeated': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed/equal': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed/stale': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed/failed': 'ready/focused/popup-open | ignored | {} | []',
		'change-governed/destroyed': 'ready/focused/popup-open | ignored | {} | []',
		'change-reported': 'ready/focused/popup-open | ignored | {} | []',
		'change-reported/failed': 'ready/focused/popup-open | ignored | {} | []',
		'change-reported/stale': 'ready/focused/popup-open | ignored | {} | []',
		'queue-resumed': 'ready/focused/popup-open | ignored | {} | []',
		'waiting-change-due': 'ready/focused/popup-open | ignored | {} | []',
		'held-write-released': 'ready/focused/popup-open | ignored | {} | []',
		'program-value-set':
			'ready/focused/popup-open | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused/popup-open | accepted | {} | []',
		'focused/pointer': 'ready/focused/popup-open | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/focused/popup-open | ignored | {} | []',
		'focus-lost': 'ready/popup-open | accepted | {"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"}]',
		'popup-opened': 'ready/focused/popup-open | ignored | {} | []',
		'popup-closed': 'ready/focused | accepted | {"popup":"closed"} | []',
		'popup-closed/escape-key': 'ready/focused | accepted | {"popup":"closed"} | []',
		'popup-closed/outside-press':
			'ready | accepted | {"touched":true,"focus":{"kind":"blurred"},"popup":"closed"} | [{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'popup-closed/focus-out':
			'ready | accepted | {"touched":true,"focus":{"kind":"blurred"},"popup":"closed"} | [{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'field-render-passed': 'ready/focused/popup-open | ignored | {} | []',
		'field-render-passed/start': 'ready/focused/popup-open | ignored | {} | []',
		'owner-render-passed': 'ready/focused/popup-open | ignored | {} | []',
		'owner-render-passed/stale': 'ready/focused/popup-open | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form/focused/popup-open': {
		'value-input-changed':
			'ready/input-and-form/focused/popup-open | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form/focused/popup-open | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'value-input-changed/undefined': 'ready/form/focused/popup-open | ignored | {} | []',
		'default-value-input-changed': 'ready/form/focused/popup-open | ignored | {} | []',
		'disabled-input-changed':
			'ready/form/disabled/popup-open | accepted | {"disabledByInput":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/form/focused/popup-open | ignored | {} | []',
		'governor-disabled-changed':
			'ready/form/disabled/governor/popup-open | accepted | {"disabledByGovernor":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/form/focused/popup-open | ignored | {} | []',
		'field-disabled-changed':
			'ready/form/disabled/field/popup-open | accepted | {"disabledByField":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/form/focused/popup-open | ignored | {} | []',
		'readonly-input-changed':
			'ready/form/readonly/popup-open | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form/focused/popup-open | ignored | {} | []',
		'id-input-changed': 'ready/form/focused/popup-open | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/focused/popup-open | ignored | {} | []',
		'initialised/start': 'ready/form/focused/popup-open | ignored | {} | []',
		'start-changed': 'ready/form/focused/popup-open | ignored | {} | []',
		'start-changed/start': 'ready/form/focused/popup-open | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/form/focused/popup-open | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/focused/popup-open | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/focused/popup-open | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/focused/popup-open | ignored | {} | []',
		'label-resolved/none': 'ready/form/focused/popup-open | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/focused/popup-open | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/form/disabled/popup-open | accepted | {"disabledByForm":true,"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/form/focused/popup-open | ignored | {} | []',
		'form-change-registered': 'ready/form/focused/popup-open | accepted | {} | []',
		'form-touch-registered': 'ready/form/focused/popup-open | accepted | {} | []',
		'change-proposed':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"reporting","id":1,"value":false,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[]},"proposals":1} | [{"type":"report-change","id":1,"listener":"onChange","value":false}]',
		'change-proposed/item-press':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/form/focused/popup-open | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked':
			'ready/form/focused/popup-open | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-canceled/stale': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-announced': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-announced/stale': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed/repeated': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed/equal': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed/stale': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed/failed': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-reported': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-reported/failed': 'ready/form/focused/popup-open | ignored | {} | []',
		'change-reported/stale': 'ready/form/focused/popup-open | ignored | {} | []',
		'queue-resumed': 'ready/form/focused/popup-open | ignored | {} | []',
		'waiting-change-due': 'ready/form/focused/popup-open | ignored | {} | []',
		'held-write-released': 'ready/form/focused/popup-open | ignored | {} | []',
		'program-value-set':
			'ready/form/focused/popup-open | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form/focused/popup-open | accepted | {} | []',
		'focused/pointer': 'ready/form/focused/popup-open | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/focused/popup-open | ignored | {} | []',
		'focus-lost':
			'ready/form/popup-open | accepted | {"focus":{"kind":"blurred"}} | [{"type":"report-field-unfocused"}]',
		'popup-opened': 'ready/form/focused/popup-open | ignored | {} | []',
		'popup-closed': 'ready/form/focused | accepted | {"popup":"closed"} | []',
		'popup-closed/escape-key': 'ready/form/focused | accepted | {"popup":"closed"} | []',
		'popup-closed/outside-press':
			'ready/form | accepted | {"touched":true,"focus":{"kind":"blurred"},"popup":"closed"} | [{"type":"report-touched","listener":"onTouched"},{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'popup-closed/focus-out':
			'ready/form | accepted | {"touched":true,"focus":{"kind":"blurred"},"popup":"closed"} | [{"type":"report-touched","listener":"onTouched"},{"type":"emit-touched"},{"type":"report-field-blurred"}]',
		'field-render-passed': 'ready/form/focused/popup-open | ignored | {} | []',
		'field-render-passed/start': 'ready/form/focused/popup-open | ignored | {} | []',
		'owner-render-passed': 'ready/form/focused/popup-open | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/focused/popup-open | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form/disabled': {
		'value-input-changed':
			'ready/input-and-form/disabled | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form/disabled | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'ready/form/disabled | ignored | {} | []',
		'default-value-input-changed': 'ready/form/disabled | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/disabled | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/disabled | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/disabled | ignored | {} | []',
		'readonly-input-changed':
			'ready/form/disabled | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form/disabled | ignored | {} | []',
		'id-input-changed': 'ready/form/disabled | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/disabled | ignored | {} | []',
		'initialised/start': 'ready/form/disabled | ignored | {} | []',
		'start-changed': 'ready/form/disabled | ignored | {} | []',
		'start-changed/start': 'ready/form/disabled | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/form/disabled | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/disabled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/form/disabled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/form/disabled | ignored | {} | []',
		'label-resolved/none': 'ready/form/disabled | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/disabled | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed': 'ready/form/disabled | ignored | {} | []',
		'form-disabled-changed/off':
			'ready/form | accepted | {"disabledByForm":false} | [{"type":"relay-disabled","disabled":false},{"type":"report-field-disabled","disabled":false}]',
		'form-change-registered': 'ready/form/disabled | accepted | {} | []',
		'form-touch-registered':
			'ready/form/disabled | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/same': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/same-announced': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/same-reported':
			'ready/form/disabled | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/clear-press': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/escape-key': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/form/disabled | ignored | {} | []',
		'change-proposed/asked': 'ready/form/disabled | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'ready/form/disabled | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/form/disabled | ignored | {} | []',
		'change-canceled/stale': 'ready/form/disabled | ignored | {} | []',
		'change-announced': 'ready/form/disabled | ignored | {} | []',
		'change-announced/stale': 'ready/form/disabled | ignored | {} | []',
		'change-governed': 'ready/form/disabled | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/disabled | ignored | {} | []',
		'change-governed/repeated': 'ready/form/disabled | ignored | {} | []',
		'change-governed/equal': 'ready/form/disabled | ignored | {} | []',
		'change-governed/stale': 'ready/form/disabled | ignored | {} | []',
		'change-governed/failed': 'ready/form/disabled | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/disabled | ignored | {} | []',
		'change-reported': 'ready/form/disabled | ignored | {} | []',
		'change-reported/failed': 'ready/form/disabled | ignored | {} | []',
		'change-reported/stale': 'ready/form/disabled | ignored | {} | []',
		'queue-resumed': 'ready/form/disabled | ignored | {} | []',
		'waiting-change-due': 'ready/form/disabled | ignored | {} | []',
		'held-write-released': 'ready/form/disabled | ignored | {} | []',
		'program-value-set':
			'ready/form/disabled | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form/disabled | ignored | {} | []',
		'focused/pointer': 'ready/form/disabled | ignored | {} | []',
		blurred: 'ready/form/disabled | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/disabled | ignored | {} | []',
		'popup-opened': 'ready/form/disabled/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/disabled | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/disabled | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/disabled | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/disabled | ignored | {} | []',
		'field-render-passed': 'ready/form/disabled | ignored | {} | []',
		'field-render-passed/start': 'ready/form/disabled | ignored | {} | []',
		'owner-render-passed': 'ready/form/disabled | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/disabled | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/disabled/governor': {
		'value-input-changed':
			'ready/input/disabled/governor | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/disabled/governor | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/disabled/governor | ignored | {} | []',
		'default-value-input-changed': 'ready/disabled/governor | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled/governor | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/disabled/governor | ignored | {} | []',
		'governor-disabled-changed': 'ready/disabled/governor | ignored | {} | []',
		'governor-disabled-changed/off':
			'ready | accepted | {"disabledByGovernor":false} | [{"type":"relay-disabled","disabled":false},{"type":"report-field-disabled","disabled":false}]',
		'field-disabled-changed': 'ready/disabled/governor | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/disabled/governor | ignored | {} | []',
		'readonly-input-changed':
			'ready/disabled/governor | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/disabled/governor | ignored | {} | []',
		'id-input-changed': 'ready/disabled/governor | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/disabled/governor | ignored | {} | []',
		'initialised/start': 'ready/disabled/governor | ignored | {} | []',
		'start-changed': 'ready/disabled/governor | ignored | {} | []',
		'start-changed/start': 'ready/disabled/governor | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/disabled/governor | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/disabled/governor | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/disabled/governor | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/disabled/governor | ignored | {} | []',
		'label-resolved/none': 'ready/disabled/governor | ignored | {} | []',
		'form-value-written':
			'ready/form-written/disabled/governor | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed': 'ready/disabled/governor | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/disabled/governor | ignored | {} | []',
		'form-change-registered':
			'ready/form/disabled/governor | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/same-announced': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/same-reported':
			'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
		'change-proposed/asked':
			'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/disabled/governor | ignored | {} | []',
		'change-canceled/stale': 'ready/disabled/governor | ignored | {} | []',
		'change-announced': 'ready/disabled/governor | ignored | {} | []',
		'change-announced/stale': 'ready/disabled/governor | ignored | {} | []',
		'change-governed': 'ready/disabled/governor | ignored | {} | []',
		'change-governed/vetoed': 'ready/disabled/governor | ignored | {} | []',
		'change-governed/repeated': 'ready/disabled/governor | ignored | {} | []',
		'change-governed/equal': 'ready/disabled/governor | ignored | {} | []',
		'change-governed/stale': 'ready/disabled/governor | ignored | {} | []',
		'change-governed/failed': 'ready/disabled/governor | ignored | {} | []',
		'change-governed/destroyed': 'ready/disabled/governor | ignored | {} | []',
		'change-reported': 'ready/disabled/governor | ignored | {} | []',
		'change-reported/failed': 'ready/disabled/governor | ignored | {} | []',
		'change-reported/stale': 'ready/disabled/governor | ignored | {} | []',
		'queue-resumed': 'ready/disabled/governor | ignored | {} | []',
		'waiting-change-due': 'ready/disabled/governor | ignored | {} | []',
		'held-write-released': 'ready/disabled/governor | ignored | {} | []',
		'program-value-set':
			'ready/disabled/governor | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/disabled/governor | ignored | {} | []',
		'focused/pointer': 'ready/disabled/governor | ignored | {} | []',
		blurred: 'ready/disabled/governor | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/disabled/governor | ignored | {} | []',
		'popup-opened': 'ready/disabled/governor/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/disabled/governor | ignored | {} | []',
		'popup-closed/escape-key': 'ready/disabled/governor | ignored | {} | []',
		'popup-closed/outside-press': 'ready/disabled/governor | ignored | {} | []',
		'popup-closed/focus-out': 'ready/disabled/governor | ignored | {} | []',
		'field-render-passed': 'ready/disabled/governor | ignored | {} | []',
		'field-render-passed/start': 'ready/disabled/governor | ignored | {} | []',
		'owner-render-passed': 'ready/disabled/governor | ignored | {} | []',
		'owner-render-passed/stale': 'ready/disabled/governor | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/disabled/field': {
		'value-input-changed':
			'ready/input/disabled/field | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/disabled/field | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/disabled/field | ignored | {} | []',
		'default-value-input-changed': 'ready/disabled/field | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled/field | accepted | {"disabledByInput":true} | [{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/disabled/field | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/disabled/field | ignored | {} | []',
		'field-disabled-changed': 'ready/disabled/field | ignored | {} | []',
		'field-disabled-changed/off':
			'ready | accepted | {"disabledByField":false} | [{"type":"relay-disabled","disabled":false}]',
		'readonly-input-changed':
			'ready/disabled/field | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/disabled/field | ignored | {} | []',
		'id-input-changed': 'ready/disabled/field | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/disabled/field | ignored | {} | []',
		'initialised/start': 'ready/disabled/field | ignored | {} | []',
		'start-changed': 'ready/disabled/field | ignored | {} | []',
		'start-changed/start': 'ready/disabled/field | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/disabled/field | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/disabled/field | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/disabled/field | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/disabled/field | ignored | {} | []',
		'label-resolved/none': 'ready/disabled/field | ignored | {} | []',
		'form-value-written':
			'ready/form-written/disabled/field | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByForm":true} | [{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/disabled/field | ignored | {} | []',
		'form-change-registered':
			'ready/form/disabled/field | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/disabled/field | ignored | {} | []',
		'change-proposed': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/same': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/same-announced': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/same-reported':
			'ready/disabled/field | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/clear-press': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/escape-key': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/disabled/field | ignored | {} | []',
		'change-proposed/asked': 'ready/disabled/field | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'ready/disabled/field | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/disabled/field | ignored | {} | []',
		'change-canceled/stale': 'ready/disabled/field | ignored | {} | []',
		'change-announced': 'ready/disabled/field | ignored | {} | []',
		'change-announced/stale': 'ready/disabled/field | ignored | {} | []',
		'change-governed': 'ready/disabled/field | ignored | {} | []',
		'change-governed/vetoed': 'ready/disabled/field | ignored | {} | []',
		'change-governed/repeated': 'ready/disabled/field | ignored | {} | []',
		'change-governed/equal': 'ready/disabled/field | ignored | {} | []',
		'change-governed/stale': 'ready/disabled/field | ignored | {} | []',
		'change-governed/failed': 'ready/disabled/field | ignored | {} | []',
		'change-governed/destroyed': 'ready/disabled/field | ignored | {} | []',
		'change-reported': 'ready/disabled/field | ignored | {} | []',
		'change-reported/failed': 'ready/disabled/field | ignored | {} | []',
		'change-reported/stale': 'ready/disabled/field | ignored | {} | []',
		'queue-resumed': 'ready/disabled/field | ignored | {} | []',
		'waiting-change-due': 'ready/disabled/field | ignored | {} | []',
		'held-write-released': 'ready/disabled/field | ignored | {} | []',
		'program-value-set':
			'ready/disabled/field | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/disabled/field | ignored | {} | []',
		'focused/pointer': 'ready/disabled/field | ignored | {} | []',
		blurred: 'ready/disabled/field | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/disabled/field | ignored | {} | []',
		'popup-opened': 'ready/disabled/field/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/disabled/field | ignored | {} | []',
		'popup-closed/escape-key': 'ready/disabled/field | ignored | {} | []',
		'popup-closed/outside-press': 'ready/disabled/field | ignored | {} | []',
		'popup-closed/focus-out': 'ready/disabled/field | ignored | {} | []',
		'field-render-passed': 'ready/disabled/field | ignored | {} | []',
		'field-render-passed/start': 'ready/disabled/field | ignored | {} | []',
		'owner-render-passed': 'ready/disabled/field | ignored | {} | []',
		'owner-render-passed/stale': 'ready/disabled/field | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/labelled': {
		'value-input-changed':
			'ready/input/labelled | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/labelled | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/labelled | ignored | {} | []',
		'default-value-input-changed': 'ready/labelled | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"mark-label","id":"label-1","disabled":true},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/labelled | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"mark-label","id":"label-1","disabled":true},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/labelled | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"mark-label","id":"label-1","disabled":true},{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/labelled | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/labelled | ignored | {} | []',
		'id-input-changed': 'ready/labelled | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/labelled | ignored | {} | []',
		'initialised/start': 'ready/labelled | ignored | {} | []',
		'start-changed': 'ready/labelled | ignored | {} | []',
		'start-changed/start': 'ready/labelled | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/labelled | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/labelled | ignored | {} | []',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"unmark-label","id":"label-1","generated":true},{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field':
			'ready | accepted | {"label":{"kind":"none"}} | [{"type":"unmark-label","id":"label-1","generated":true}]',
		'label-resolved/none':
			'ready | accepted | {"label":{"kind":"none"}} | [{"type":"unmark-label","id":"label-1","generated":true}]',
		'form-value-written':
			'ready/form-written/labelled | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"mark-label","id":"label-1","disabled":true},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/labelled | ignored | {} | []',
		'form-change-registered':
			'ready/form/labelled | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/labelled | ignored | {} | []',
		'change-proposed':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same': 'ready/labelled | ignored | {} | []',
		'change-proposed/same-announced':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported': 'ready/labelled | accepted | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-proposed/item-press':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"item-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"item-press","cause":"click"}]',
		'change-proposed/clear-press':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"clear-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"clear-press","cause":"click"}]',
		'change-proposed/escape-key':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"escape-key","cause":"key","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"escape-key","cause":"key"}]',
		'change-proposed/chip-remove-press':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"chip-remove-press","cause":"click","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"chip-remove-press","cause":"click"}]',
		'change-proposed/asked':
			'ready/labelled | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-change","cause":"click","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"input-change","cause":"click"}]',
		'change-proposed/same/asked': 'ready/labelled | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
		'change-canceled': 'ready/labelled | ignored | {} | []',
		'change-canceled/stale': 'ready/labelled | ignored | {} | []',
		'change-announced': 'ready/labelled | ignored | {} | []',
		'change-announced/stale': 'ready/labelled | ignored | {} | []',
		'change-governed': 'ready/labelled | ignored | {} | []',
		'change-governed/vetoed': 'ready/labelled | ignored | {} | []',
		'change-governed/repeated': 'ready/labelled | ignored | {} | []',
		'change-governed/equal': 'ready/labelled | ignored | {} | []',
		'change-governed/stale': 'ready/labelled | ignored | {} | []',
		'change-governed/failed': 'ready/labelled | ignored | {} | []',
		'change-governed/destroyed': 'ready/labelled | ignored | {} | []',
		'change-reported': 'ready/labelled | ignored | {} | []',
		'change-reported/failed': 'ready/labelled | ignored | {} | []',
		'change-reported/stale': 'ready/labelled | ignored | {} | []',
		'queue-resumed': 'ready/labelled | ignored | {} | []',
		'waiting-change-due': 'ready/labelled | ignored | {} | []',
		'held-write-released': 'ready/labelled | ignored | {} | []',
		'program-value-set':
			'ready/labelled | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/labelled | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/labelled | ignored | {} | []',
		'popup-opened': 'ready/labelled/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/labelled | ignored | {} | []',
		'popup-closed/escape-key': 'ready/labelled | ignored | {} | []',
		'popup-closed/outside-press': 'ready/labelled | ignored | {} | []',
		'popup-closed/focus-out': 'ready/labelled | ignored | {} | []',
		'field-render-passed': 'ready/labelled | ignored | {} | []',
		'field-render-passed/start': 'ready/labelled | ignored | {} | []',
		'owner-render-passed': 'ready/labelled | ignored | {} | []',
		'owner-render-passed/stale': 'ready/labelled | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"unmark-label","id":"label-1","generated":true}]',
	},
	'ready/announcing': {
		'value-input-changed':
			'ready/input/announcing | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/announcing | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/announcing | ignored | {} | []',
		'default-value-input-changed': 'ready/announcing | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/announcing | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/announcing | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/announcing | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/announcing | ignored | {} | []',
		'id-input-changed': 'ready/announcing | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/announcing | ignored | {} | []',
		'initialised/start': 'ready/announcing | ignored | {} | []',
		'start-changed': 'ready/announcing | ignored | {} | []',
		'start-changed/start': 'ready/announcing | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/announcing | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/announcing | ignored | {} | []',
		'label-resolved/none': 'ready/announcing | ignored | {} | []',
		'form-value-written':
			'ready/form-written/announcing | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/announcing | ignored | {} | []',
		'form-change-registered':
			'ready/form/announcing | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/announcing | ignored | {} | []',
		'change-proposed':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-canceled/stale': 'ready/announcing | ignored | {} | []',
		'change-announced':
			'ready/awaiting-render | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"none"}} | [{"type":"await-field-render"},{"type":"emit-change","value":true},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-announced/stale': 'ready/announcing | ignored | {} | []',
		'change-governed': 'ready/announcing | ignored | {} | []',
		'change-governed/vetoed': 'ready/announcing | ignored | {} | []',
		'change-governed/repeated': 'ready/announcing | ignored | {} | []',
		'change-governed/equal': 'ready/announcing | ignored | {} | []',
		'change-governed/stale': 'ready/announcing | ignored | {} | []',
		'change-governed/failed': 'ready/announcing | ignored | {} | []',
		'change-governed/destroyed': 'ready/announcing | ignored | {} | []',
		'change-reported': 'ready/announcing | ignored | {} | []',
		'change-reported/failed': 'ready/announcing | ignored | {} | []',
		'change-reported/stale': 'ready/announcing | ignored | {} | []',
		'queue-resumed': 'ready/announcing | ignored | {} | []',
		'waiting-change-due': 'ready/announcing | ignored | {} | []',
		'held-write-released': 'ready/announcing | ignored | {} | []',
		'program-value-set':
			'ready/announcing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/announcing | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/announcing | ignored | {} | []',
		'popup-opened': 'ready/announcing/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/announcing | ignored | {} | []',
		'popup-closed/escape-key': 'ready/announcing | ignored | {} | []',
		'popup-closed/outside-press': 'ready/announcing | ignored | {} | []',
		'popup-closed/focus-out': 'ready/announcing | ignored | {} | []',
		'field-render-passed': 'ready/announcing | ignored | {} | []',
		'field-render-passed/start': 'ready/announcing | ignored | {} | []',
		'owner-render-passed': 'ready/announcing | ignored | {} | []',
		'owner-render-passed/stale': 'ready/announcing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input/announcing': {
		'value-input-changed':
			'ready/input/announcing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'ready/input/announcing | ignored | {} | []',
		'value-input-changed/undefined': 'ready/announcing | accepted | {"owner":{"kind":"self"}} | []',
		'default-value-input-changed': 'ready/input/announcing | ignored | {} | []',
		'disabled-input-changed':
			'ready/input/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input/announcing | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input/announcing | ignored | {} | []',
		'field-disabled-changed':
			'ready/input/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input/announcing | ignored | {} | []',
		'readonly-input-changed':
			'ready/input/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input/announcing | ignored | {} | []',
		'id-input-changed': 'ready/input/announcing | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input/announcing | ignored | {} | []',
		'initialised/start': 'ready/input/announcing | ignored | {} | []',
		'start-changed': 'ready/input/announcing | ignored | {} | []',
		'start-changed/start': 'ready/input/announcing | ignored | {} | []',
		rendered: 'ready/input/announcing | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input/announcing | ignored | {} | []',
		'label-resolved/none': 'ready/input/announcing | ignored | {} | []',
		'form-value-written':
			'ready/input/form-written/announcing | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input/announcing | ignored | {} | []',
		'form-change-registered':
			'ready/input-and-form/announcing | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/input/announcing | ignored | {} | []',
		'change-proposed':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/input/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/input | accepted | {"pending":{"kind":"none"}} | []',
		'change-canceled/stale': 'ready/input/announcing | ignored | {} | []',
		'change-announced':
			'ready/input/awaiting-answer | accepted | {"owner":{"kind":"input","answer":{"kind":"awaited","id":1,"value":true}},"pending":{"kind":"none"}} | [{"type":"await-owner-render","id":1},{"type":"emit-change","value":true}]',
		'change-announced/stale': 'ready/input/announcing | ignored | {} | []',
		'change-governed': 'ready/input/announcing | ignored | {} | []',
		'change-governed/vetoed': 'ready/input/announcing | ignored | {} | []',
		'change-governed/repeated': 'ready/input/announcing | ignored | {} | []',
		'change-governed/equal': 'ready/input/announcing | ignored | {} | []',
		'change-governed/stale': 'ready/input/announcing | ignored | {} | []',
		'change-governed/failed': 'ready/input/announcing | ignored | {} | []',
		'change-governed/destroyed': 'ready/input/announcing | ignored | {} | []',
		'change-reported': 'ready/input/announcing | ignored | {} | []',
		'change-reported/failed': 'ready/input/announcing | ignored | {} | []',
		'change-reported/stale': 'ready/input/announcing | ignored | {} | []',
		'queue-resumed': 'ready/input/announcing | ignored | {} | []',
		'waiting-change-due': 'ready/input/announcing | ignored | {} | []',
		'held-write-released': 'ready/input/announcing | ignored | {} | []',
		'program-value-set':
			'ready/input/announcing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/input/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input/announcing | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input/announcing | ignored | {} | []',
		'popup-opened': 'ready/input/announcing/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input/announcing | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input/announcing | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input/announcing | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input/announcing | ignored | {} | []',
		'field-render-passed': 'ready/input/announcing | ignored | {} | []',
		'field-render-passed/start': 'ready/input/announcing | ignored | {} | []',
		'owner-render-passed': 'ready/input/announcing | ignored | {} | []',
		'owner-render-passed/stale': 'ready/input/announcing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form/announcing': {
		'value-input-changed':
			'ready/input-and-form/announcing | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form/announcing | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'ready/form/announcing | ignored | {} | []',
		'default-value-input-changed': 'ready/form/announcing | ignored | {} | []',
		'disabled-input-changed':
			'ready/form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/form/announcing | ignored | {} | []',
		'governor-disabled-changed':
			'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/form/announcing | ignored | {} | []',
		'field-disabled-changed':
			'ready/form/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/form/announcing | ignored | {} | []',
		'readonly-input-changed':
			'ready/form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form/announcing | ignored | {} | []',
		'id-input-changed': 'ready/form/announcing | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/announcing | ignored | {} | []',
		'initialised/start': 'ready/form/announcing | ignored | {} | []',
		'start-changed': 'ready/form/announcing | ignored | {} | []',
		'start-changed/start': 'ready/form/announcing | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/form/announcing | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/announcing | ignored | {} | []',
		'label-resolved/none': 'ready/form/announcing | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/announcing | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/form/announcing | ignored | {} | []',
		'form-change-registered': 'ready/form/announcing | accepted | {} | []',
		'form-touch-registered':
			'ready/form/announcing | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		'change-canceled/stale': 'ready/form/announcing | ignored | {} | []',
		'change-announced':
			'ready/form/reporting | accepted | {"value":true,"pending":{"kind":"reporting","id":1,"value":true,"settle":null,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[]}} | [{"type":"report-change","id":1,"listener":"onChange","value":true}]',
		'change-announced/stale': 'ready/form/announcing | ignored | {} | []',
		'change-governed': 'ready/form/announcing | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/announcing | ignored | {} | []',
		'change-governed/repeated': 'ready/form/announcing | ignored | {} | []',
		'change-governed/equal': 'ready/form/announcing | ignored | {} | []',
		'change-governed/stale': 'ready/form/announcing | ignored | {} | []',
		'change-governed/failed': 'ready/form/announcing | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/announcing | ignored | {} | []',
		'change-reported': 'ready/form/announcing | ignored | {} | []',
		'change-reported/failed': 'ready/form/announcing | ignored | {} | []',
		'change-reported/stale': 'ready/form/announcing | ignored | {} | []',
		'queue-resumed': 'ready/form/announcing | ignored | {} | []',
		'waiting-change-due': 'ready/form/announcing | ignored | {} | []',
		'held-write-released': 'ready/form/announcing | ignored | {} | []',
		'program-value-set':
			'ready/form/announcing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/announcing | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/announcing | ignored | {} | []',
		'popup-opened': 'ready/form/announcing/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/announcing | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/announcing | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/announcing | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/announcing | ignored | {} | []',
		'field-render-passed': 'ready/form/announcing | ignored | {} | []',
		'field-render-passed/start': 'ready/form/announcing | ignored | {} | []',
		'owner-render-passed': 'ready/form/announcing | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/announcing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input-and-form/announcing': {
		'value-input-changed':
			'ready/input-and-form/announcing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'ready/input-and-form/announcing | ignored | {} | []',
		'value-input-changed/undefined':
			'ready/form/announcing | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'default-value-input-changed': 'ready/input-and-form/announcing | ignored | {} | []',
		'disabled-input-changed':
			'ready/input-and-form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input-and-form/announcing | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input-and-form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input-and-form/announcing | ignored | {} | []',
		'field-disabled-changed':
			'ready/input-and-form/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input-and-form/announcing | ignored | {} | []',
		'readonly-input-changed':
			'ready/input-and-form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input-and-form/announcing | ignored | {} | []',
		'id-input-changed': 'ready/input-and-form/announcing | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input-and-form/announcing | ignored | {} | []',
		'initialised/start': 'ready/input-and-form/announcing | ignored | {} | []',
		'start-changed': 'ready/input-and-form/announcing | ignored | {} | []',
		'start-changed/start': 'ready/input-and-form/announcing | ignored | {} | []',
		rendered: 'ready/input-and-form/announcing | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input-and-form/announcing | ignored | {} | []',
		'label-resolved/none': 'ready/input-and-form/announcing | ignored | {} | []',
		'form-value-written':
			'ready/input-and-form/form-written/announcing | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input-and-form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input-and-form/announcing | ignored | {} | []',
		'form-change-registered': 'ready/input-and-form/announcing | accepted | {} | []',
		'form-touch-registered':
			'ready/input-and-form/announcing | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/input-and-form/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/input-and-form | accepted | {"pending":{"kind":"none"}} | []',
		'change-canceled/stale': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-announced':
			'ready/input-and-form/reporting | accepted | {"value":true,"pending":{"kind":"reporting","id":1,"value":true,"settle":null,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[]}} | [{"type":"report-change","id":1,"listener":"onChange","value":true}]',
		'change-announced/stale': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed/vetoed': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed/repeated': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed/equal': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed/stale': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed/failed': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-governed/destroyed': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-reported': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-reported/failed': 'ready/input-and-form/announcing | ignored | {} | []',
		'change-reported/stale': 'ready/input-and-form/announcing | ignored | {} | []',
		'queue-resumed': 'ready/input-and-form/announcing | ignored | {} | []',
		'waiting-change-due': 'ready/input-and-form/announcing | ignored | {} | []',
		'held-write-released': 'ready/input-and-form/announcing | ignored | {} | []',
		'program-value-set':
			'ready/input-and-form/announcing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input-and-form/announcing | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input-and-form/announcing | ignored | {} | []',
		'popup-opened': 'ready/input-and-form/announcing/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input-and-form/announcing | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input-and-form/announcing | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input-and-form/announcing | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input-and-form/announcing | ignored | {} | []',
		'field-render-passed': 'ready/input-and-form/announcing | ignored | {} | []',
		'field-render-passed/start': 'ready/input-and-form/announcing | ignored | {} | []',
		'owner-render-passed': 'ready/input-and-form/announcing | ignored | {} | []',
		'owner-render-passed/stale': 'ready/input-and-form/announcing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/queued': {
		'value-input-changed':
			'ready/input/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/queued | ignored | {} | []',
		'default-value-input-changed': 'ready/queued | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/queued | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/queued | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/queued | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/queued | ignored | {} | []',
		'id-input-changed': 'ready/queued | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/queued | ignored | {} | []',
		'initialised/start': 'ready/queued | ignored | {} | []',
		'start-changed': 'ready/queued | ignored | {} | []',
		'start-changed/start': 'ready/queued | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/queued | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/queued | ignored | {} | []',
		'label-resolved/none': 'ready/queued | ignored | {} | []',
		'form-value-written':
			'ready/form-written/queued | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/queued | ignored | {} | []',
		'form-change-registered':
			'ready/form/queued | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/queued | ignored | {} | []',
		'change-proposed':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-canceled/stale': 'ready/queued | ignored | {} | []',
		'change-announced':
			'ready/resuming/queued | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-announced/stale': 'ready/queued | ignored | {} | []',
		'change-governed': 'ready/queued | ignored | {} | []',
		'change-governed/vetoed': 'ready/queued | ignored | {} | []',
		'change-governed/repeated': 'ready/queued | ignored | {} | []',
		'change-governed/equal': 'ready/queued | ignored | {} | []',
		'change-governed/stale': 'ready/queued | ignored | {} | []',
		'change-governed/failed': 'ready/queued | ignored | {} | []',
		'change-governed/destroyed': 'ready/queued | ignored | {} | []',
		'change-reported': 'ready/queued | ignored | {} | []',
		'change-reported/failed': 'ready/queued | ignored | {} | []',
		'change-reported/stale': 'ready/queued | ignored | {} | []',
		'queue-resumed': 'ready/queued | ignored | {} | []',
		'waiting-change-due': 'ready/queued | ignored | {} | []',
		'held-write-released': 'ready/queued | ignored | {} | []',
		'program-value-set':
			'ready/queued | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/queued | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/queued | ignored | {} | []',
		'popup-opened': 'ready/queued/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/queued | ignored | {} | []',
		'popup-closed/escape-key': 'ready/queued | ignored | {} | []',
		'popup-closed/outside-press': 'ready/queued | ignored | {} | []',
		'popup-closed/focus-out': 'ready/queued | ignored | {} | []',
		'field-render-passed': 'ready/queued | ignored | {} | []',
		'field-render-passed/start': 'ready/queued | ignored | {} | []',
		'owner-render-passed': 'ready/queued | ignored | {} | []',
		'owner-render-passed/stale': 'ready/queued | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/governing': {
		'value-input-changed':
			'ready/input/governing | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/governing | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/governing | ignored | {} | []',
		'default-value-input-changed': 'ready/governing | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/governing | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/governing | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/governing | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/governing | ignored | {} | []',
		'id-input-changed': 'ready/governing | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/governing | ignored | {} | []',
		'initialised/start': 'ready/governing | ignored | {} | []',
		'start-changed': 'ready/governing | ignored | {} | []',
		'start-changed/start': 'ready/governing | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/governing | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/governing | ignored | {} | []',
		'label-resolved/none': 'ready/governing | ignored | {} | []',
		'form-value-written':
			'ready/form-written/governing | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/governing | ignored | {} | []',
		'form-change-registered':
			'ready/form/governing | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/governing | ignored | {} | []',
		'change-proposed':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/governing | ignored | {} | []',
		'change-canceled/stale': 'ready/governing | ignored | {} | []',
		'change-announced': 'ready/governing | ignored | {} | []',
		'change-announced/stale': 'ready/governing | ignored | {} | []',
		'change-governed': 'ready | accepted | {"pending":{"kind":"none"}} | [{"type":"emit-change","value":true}]',
		'change-governed/vetoed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/repeated': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/equal': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/stale': 'ready/governing | ignored | {} | []',
		'change-governed/failed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/destroyed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-reported': 'ready/governing | ignored | {} | []',
		'change-reported/failed': 'ready/governing | ignored | {} | []',
		'change-reported/stale': 'ready/governing | ignored | {} | []',
		'queue-resumed': 'ready/governing | ignored | {} | []',
		'waiting-change-due': 'ready/governing | ignored | {} | []',
		'held-write-released': 'ready/governing | ignored | {} | []',
		'program-value-set':
			'ready/governing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/governing | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/governing | ignored | {} | []',
		'popup-opened': 'ready/governing/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/governing | ignored | {} | []',
		'popup-closed/escape-key': 'ready/governing | ignored | {} | []',
		'popup-closed/outside-press': 'ready/governing | ignored | {} | []',
		'popup-closed/focus-out': 'ready/governing | ignored | {} | []',
		'field-render-passed': 'ready/governing | ignored | {} | []',
		'field-render-passed/start': 'ready/governing | ignored | {} | []',
		'owner-render-passed': 'ready/governing | ignored | {} | []',
		'owner-render-passed/stale': 'ready/governing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/governing/queued': {
		'value-input-changed':
			'ready/input/governing/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/governing/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/governing/queued | ignored | {} | []',
		'default-value-input-changed': 'ready/governing/queued | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/governing/queued | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/governing/queued | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/governing/queued | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/governing/queued | ignored | {} | []',
		'id-input-changed': 'ready/governing/queued | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/governing/queued | ignored | {} | []',
		'initialised/start': 'ready/governing/queued | ignored | {} | []',
		'start-changed': 'ready/governing/queued | ignored | {} | []',
		'start-changed/start': 'ready/governing/queued | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/governing/queued | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/governing/queued | ignored | {} | []',
		'label-resolved/none': 'ready/governing/queued | ignored | {} | []',
		'form-value-written':
			'ready/form-written/governing/queued | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/governing/queued | ignored | {} | []',
		'form-change-registered':
			'ready/form/governing/queued | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/governing/queued | ignored | {} | []',
		'change-proposed':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/governing/queued | ignored | {} | []',
		'change-canceled/stale': 'ready/governing/queued | ignored | {} | []',
		'change-announced': 'ready/governing/queued | ignored | {} | []',
		'change-announced/stale': 'ready/governing/queued | ignored | {} | []',
		'change-governed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true}]',
		'change-governed/vetoed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-governed/repeated':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-governed/equal':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-governed/stale': 'ready/governing/queued | ignored | {} | []',
		'change-governed/failed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-governed/destroyed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-reported': 'ready/governing/queued | ignored | {} | []',
		'change-reported/failed': 'ready/governing/queued | ignored | {} | []',
		'change-reported/stale': 'ready/governing/queued | ignored | {} | []',
		'queue-resumed': 'ready/governing/queued | ignored | {} | []',
		'waiting-change-due': 'ready/governing/queued | ignored | {} | []',
		'held-write-released': 'ready/governing/queued | ignored | {} | []',
		'program-value-set':
			'ready/governing/queued | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/governing/queued | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/governing/queued | ignored | {} | []',
		'popup-opened': 'ready/governing/queued/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/governing/queued | ignored | {} | []',
		'popup-closed/escape-key': 'ready/governing/queued | ignored | {} | []',
		'popup-closed/outside-press': 'ready/governing/queued | ignored | {} | []',
		'popup-closed/focus-out': 'ready/governing/queued | ignored | {} | []',
		'field-render-passed': 'ready/governing/queued | ignored | {} | []',
		'field-render-passed/start': 'ready/governing/queued | ignored | {} | []',
		'owner-render-passed': 'ready/governing/queued | ignored | {} | []',
		'owner-render-passed/stale': 'ready/governing/queued | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form/governing': {
		'value-input-changed':
			'ready/input-and-form/governing | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form/governing | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'ready/form/governing | ignored | {} | []',
		'default-value-input-changed': 'ready/form/governing | ignored | {} | []',
		'disabled-input-changed':
			'ready/form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/form/governing | ignored | {} | []',
		'governor-disabled-changed':
			'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/form/governing | ignored | {} | []',
		'field-disabled-changed':
			'ready/form/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/form/governing | ignored | {} | []',
		'readonly-input-changed':
			'ready/form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/form/governing | ignored | {} | []',
		'id-input-changed': 'ready/form/governing | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/governing | ignored | {} | []',
		'initialised/start': 'ready/form/governing | ignored | {} | []',
		'start-changed': 'ready/form/governing | ignored | {} | []',
		'start-changed/start': 'ready/form/governing | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/form/governing | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/governing | ignored | {} | []',
		'label-resolved/none': 'ready/form/governing | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/governing | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/form/governing | ignored | {} | []',
		'form-change-registered': 'ready/form/governing | accepted | {} | []',
		'form-touch-registered':
			'ready/form/governing | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/governing | ignored | {} | []',
		'change-canceled/stale': 'ready/form/governing | ignored | {} | []',
		'change-announced': 'ready/form/governing | ignored | {} | []',
		'change-announced/stale': 'ready/form/governing | ignored | {} | []',
		'change-governed':
			'ready/form/reporting | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"settle":null,"reported":{"kind":"change","changes":false,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[]}} | [{"type":"report-change","id":1,"listener":"onChange","value":true}]',
		'change-governed/vetoed': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/repeated': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/equal': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/stale': 'ready/form/governing | ignored | {} | []',
		'change-governed/failed': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		'change-governed/destroyed': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		'change-reported': 'ready/form/governing | ignored | {} | []',
		'change-reported/failed': 'ready/form/governing | ignored | {} | []',
		'change-reported/stale': 'ready/form/governing | ignored | {} | []',
		'queue-resumed': 'ready/form/governing | ignored | {} | []',
		'waiting-change-due': 'ready/form/governing | ignored | {} | []',
		'held-write-released': 'ready/form/governing | ignored | {} | []',
		'program-value-set':
			'ready/form/governing | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/governing | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/governing | ignored | {} | []',
		'popup-opened': 'ready/form/governing/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/governing | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/governing | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/governing | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/governing | ignored | {} | []',
		'field-render-passed': 'ready/form/governing | ignored | {} | []',
		'field-render-passed/start': 'ready/form/governing | ignored | {} | []',
		'owner-render-passed': 'ready/form/governing | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/governing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/announcing/asked': {
		'value-input-changed':
			'ready/input/announcing/asked | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/announcing/asked | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/announcing/asked | ignored | {} | []',
		'default-value-input-changed': 'ready/announcing/asked | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/announcing/asked | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/announcing/asked | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/announcing/asked | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/announcing/asked | ignored | {} | []',
		'id-input-changed': 'ready/announcing/asked | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/announcing/asked | ignored | {} | []',
		'initialised/start': 'ready/announcing/asked | ignored | {} | []',
		'start-changed': 'ready/announcing/asked | ignored | {} | []',
		'start-changed/start': 'ready/announcing/asked | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/announcing/asked | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/announcing/asked | ignored | {} | []',
		'label-resolved/none': 'ready/announcing/asked | ignored | {} | []',
		'form-value-written':
			'ready/form-written/announcing/asked | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/announcing/asked | ignored | {} | []',
		'form-change-registered':
			'ready/form/announcing/asked | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/announcing/asked | ignored | {} | []',
		'change-proposed':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled/stale': 'ready/announcing/asked | ignored | {} | []',
		'change-announced':
			'ready/resuming/queued | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-announced/stale': 'ready/announcing/asked | ignored | {} | []',
		'change-governed': 'ready/announcing/asked | ignored | {} | []',
		'change-governed/vetoed': 'ready/announcing/asked | ignored | {} | []',
		'change-governed/repeated': 'ready/announcing/asked | ignored | {} | []',
		'change-governed/equal': 'ready/announcing/asked | ignored | {} | []',
		'change-governed/stale': 'ready/announcing/asked | ignored | {} | []',
		'change-governed/failed': 'ready/announcing/asked | ignored | {} | []',
		'change-governed/destroyed': 'ready/announcing/asked | ignored | {} | []',
		'change-reported': 'ready/announcing/asked | ignored | {} | []',
		'change-reported/failed': 'ready/announcing/asked | ignored | {} | []',
		'change-reported/stale': 'ready/announcing/asked | ignored | {} | []',
		'queue-resumed': 'ready/announcing/asked | ignored | {} | []',
		'waiting-change-due': 'ready/announcing/asked | ignored | {} | []',
		'held-write-released': 'ready/announcing/asked | ignored | {} | []',
		'program-value-set':
			'ready/announcing/asked | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/announcing/asked | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/announcing/asked | ignored | {} | []',
		'popup-opened': 'ready/announcing/asked/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/announcing/asked | ignored | {} | []',
		'popup-closed/escape-key': 'ready/announcing/asked | ignored | {} | []',
		'popup-closed/outside-press': 'ready/announcing/asked | ignored | {} | []',
		'popup-closed/focus-out': 'ready/announcing/asked | ignored | {} | []',
		'field-render-passed': 'ready/announcing/asked | ignored | {} | []',
		'field-render-passed/start': 'ready/announcing/asked | ignored | {} | []',
		'owner-render-passed': 'ready/announcing/asked | ignored | {} | []',
		'owner-render-passed/stale': 'ready/announcing/asked | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"refused"},{"type":"settle-proposal","outcome":"refused"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/governing/asked': {
		'value-input-changed':
			'ready/input/governing/asked | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/governing/asked | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/governing/asked | ignored | {} | []',
		'default-value-input-changed': 'ready/governing/asked | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/governing/asked | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/governing/asked | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/governing/asked | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/governing/asked | ignored | {} | []',
		'id-input-changed': 'ready/governing/asked | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/governing/asked | ignored | {} | []',
		'initialised/start': 'ready/governing/asked | ignored | {} | []',
		'start-changed': 'ready/governing/asked | ignored | {} | []',
		'start-changed/start': 'ready/governing/asked | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/governing/asked | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/governing/asked | ignored | {} | []',
		'label-resolved/none': 'ready/governing/asked | ignored | {} | []',
		'form-value-written':
			'ready/form-written/governing/asked | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/governing/asked | ignored | {} | []',
		'form-change-registered':
			'ready/form/governing/asked | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/governing/asked | ignored | {} | []',
		'change-proposed':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/governing/asked | ignored | {} | []',
		'change-canceled/stale': 'ready/governing/asked | ignored | {} | []',
		'change-announced': 'ready/governing/asked | ignored | {} | []',
		'change-announced/stale': 'ready/governing/asked | ignored | {} | []',
		'change-governed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"}]',
		'change-governed/vetoed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		'change-governed/repeated':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"repeated"}]',
		'change-governed/equal':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"equal"}]',
		'change-governed/stale': 'ready/governing/asked | ignored | {} | []',
		'change-governed/failed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"}]',
		'change-governed/destroyed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"destroyed"}]',
		'change-reported': 'ready/governing/asked | ignored | {} | []',
		'change-reported/failed': 'ready/governing/asked | ignored | {} | []',
		'change-reported/stale': 'ready/governing/asked | ignored | {} | []',
		'queue-resumed': 'ready/governing/asked | ignored | {} | []',
		'waiting-change-due': 'ready/governing/asked | ignored | {} | []',
		'held-write-released': 'ready/governing/asked | ignored | {} | []',
		'program-value-set':
			'ready/governing/asked | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/governing/asked | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/governing/asked | ignored | {} | []',
		'popup-opened': 'ready/governing/asked/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/governing/asked | ignored | {} | []',
		'popup-closed/escape-key': 'ready/governing/asked | ignored | {} | []',
		'popup-closed/outside-press': 'ready/governing/asked | ignored | {} | []',
		'popup-closed/focus-out': 'ready/governing/asked | ignored | {} | []',
		'field-render-passed': 'ready/governing/asked | ignored | {} | []',
		'field-render-passed/start': 'ready/governing/asked | ignored | {} | []',
		'owner-render-passed': 'ready/governing/asked | ignored | {} | []',
		'owner-render-passed/stale': 'ready/governing/asked | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"refused"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/input/awaiting-answer': {
		'value-input-changed':
			'ready/input/awaiting-render | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same': 'ready/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready | accepted | {"owner":{"kind":"self"}} | []',
		'default-value-input-changed': 'ready/input/awaiting-answer | ignored | {} | []',
		'disabled-input-changed':
			'ready/input/disabled/awaiting-answer | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input/awaiting-answer | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input/disabled/governor/awaiting-answer | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input/awaiting-answer | ignored | {} | []',
		'field-disabled-changed':
			'ready/input/disabled/field/awaiting-answer | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input/awaiting-answer | ignored | {} | []',
		'readonly-input-changed':
			'ready/input/readonly/awaiting-answer | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input/awaiting-answer | ignored | {} | []',
		'id-input-changed': 'ready/input/awaiting-answer | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input/awaiting-answer | ignored | {} | []',
		'initialised/start': 'ready/input/awaiting-answer | ignored | {} | []',
		'start-changed': 'ready/input/awaiting-answer | ignored | {} | []',
		'start-changed/start': 'ready/input/awaiting-answer | ignored | {} | []',
		rendered: 'ready/input/awaiting-answer | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input/labelled/awaiting-answer | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input/labelled/awaiting-answer | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input/awaiting-answer | ignored | {} | []',
		'label-resolved/none': 'ready/input/awaiting-answer | ignored | {} | []',
		'form-value-written':
			'ready/input/form-written/awaiting-render | accepted | {"value":true,"formWrite":{"kind":"seen"},"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input/disabled/awaiting-answer | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input/awaiting-answer | ignored | {} | []',
		'form-change-registered':
			'ready/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-proposed': 'ready/input/awaiting-answer | accepted | {} | []',
		'change-proposed/same':
			'ready/input/announcing/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-announced':
			'ready/input/announcing/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/same-reported':
			'ready/input/announcing/asked/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-proposed/item-press': 'ready/input/awaiting-answer | accepted | {} | []',
		'change-proposed/clear-press': 'ready/input/awaiting-answer | accepted | {} | []',
		'change-proposed/escape-key': 'ready/input/awaiting-answer | accepted | {} | []',
		'change-proposed/chip-remove-press': 'ready/input/awaiting-answer | accepted | {} | []',
		'change-proposed/asked':
			'ready/input/awaiting-answer | accepted | {} | [{"type":"settle-proposal","outcome":"repeated"}]',
		'change-proposed/same/asked':
			'ready/input/announcing/asked/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
		'change-canceled': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-canceled/stale': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-announced': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-announced/stale': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed/vetoed': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed/repeated': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed/equal': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed/stale': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed/failed': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-governed/destroyed': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-reported': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-reported/failed': 'ready/input/awaiting-answer | ignored | {} | []',
		'change-reported/stale': 'ready/input/awaiting-answer | ignored | {} | []',
		'queue-resumed': 'ready/input/awaiting-answer | ignored | {} | []',
		'waiting-change-due': 'ready/input/awaiting-answer | ignored | {} | []',
		'held-write-released': 'ready/input/awaiting-answer | ignored | {} | []',
		'program-value-set':
			'ready/input/awaiting-render | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input/focused/awaiting-answer | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer':
			'ready/input/focused/awaiting-answer | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input/awaiting-answer | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input/awaiting-answer | ignored | {} | []',
		'popup-opened': 'ready/input/popup-open/awaiting-answer | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input/awaiting-answer | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input/awaiting-answer | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input/awaiting-answer | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input/awaiting-answer | ignored | {} | []',
		'field-render-passed': 'ready/input/awaiting-answer | ignored | {} | []',
		'field-render-passed/start': 'ready/input/awaiting-answer | ignored | {} | []',
		'owner-render-passed': 'ready/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'owner-render-passed/stale': 'ready/input/awaiting-answer | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input/announcing/awaiting-answer': {
		'value-input-changed':
			'ready/input/announcing | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/announcing | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/announcing | accepted | {"owner":{"kind":"self"}} | []',
		'default-value-input-changed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'disabled-input-changed':
			'ready/input/disabled/awaiting-answer | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input/disabled/governor/awaiting-answer | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'field-disabled-changed':
			'ready/input/disabled/field/awaiting-answer | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'readonly-input-changed':
			'ready/input/readonly/awaiting-answer | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'id-input-changed': 'ready/input/announcing/awaiting-answer | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'initialised/start': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'start-changed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'start-changed/start': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		rendered: 'ready/input/announcing/awaiting-answer | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input/labelled/awaiting-answer | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input/labelled/awaiting-answer | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'label-resolved/none': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'form-value-written':
			'ready/input/form-written/announcing | accepted | {"value":true,"formWrite":{"kind":"seen"},"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input/disabled/awaiting-answer | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'form-change-registered':
			'ready/input-and-form/announcing | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-proposed':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/input/awaiting-answer | accepted | {"pending":{"kind":"none"}} | []',
		'change-canceled/stale': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-announced':
			'ready/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}},"pending":{"kind":"none"}} | [{"type":"emit-change","value":false}]',
		'change-announced/stale': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed/vetoed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed/repeated': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed/equal': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed/stale': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed/failed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-governed/destroyed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-reported': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-reported/failed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'change-reported/stale': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'queue-resumed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'waiting-change-due': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'held-write-released': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'program-value-set':
			'ready/input/announcing | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input/focused/awaiting-answer | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer':
			'ready/input/focused/awaiting-answer | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input/announcing/awaiting-answer | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'popup-opened': 'ready/input/announcing/popup-open/awaiting-answer | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'field-render-passed': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'field-render-passed/start': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		'owner-render-passed':
			'ready/input/announcing | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'owner-render-passed/stale': 'ready/input/announcing/awaiting-answer | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input/queued/awaiting-answer': {
		'value-input-changed':
			'ready/input/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/queued | accepted | {"owner":{"kind":"self"}} | []',
		'default-value-input-changed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'disabled-input-changed':
			'ready/input/disabled/awaiting-answer | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input/disabled/governor/awaiting-answer | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'field-disabled-changed':
			'ready/input/disabled/field/awaiting-answer | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'readonly-input-changed':
			'ready/input/readonly/awaiting-answer | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'id-input-changed': 'ready/input/queued/awaiting-answer | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'initialised/start': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'start-changed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'start-changed/start': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		rendered: 'ready/input/queued/awaiting-answer | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input/labelled/awaiting-answer | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input/labelled/awaiting-answer | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'label-resolved/none': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'form-value-written':
			'ready/input/form-written/queued | accepted | {"value":true,"formWrite":{"kind":"seen"},"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input/disabled/awaiting-answer | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'form-change-registered':
			'ready/input-and-form/queued | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-proposed':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/input/queued/awaiting-answer | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled':
			'ready/input/resuming/queued/awaiting-answer | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"resume-queue"}]',
		'change-canceled/stale': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-announced':
			'ready/input/resuming/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":false}]',
		'change-announced/stale': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed/vetoed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed/repeated': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed/equal': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed/stale': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed/failed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-governed/destroyed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-reported': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-reported/failed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'change-reported/stale': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'queue-resumed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'waiting-change-due': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'held-write-released': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'program-value-set':
			'ready/input/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input/focused/awaiting-answer | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer':
			'ready/input/focused/awaiting-answer | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input/queued/awaiting-answer | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'popup-opened': 'ready/input/queued/popup-open/awaiting-answer | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'field-render-passed': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'field-render-passed/start': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		'owner-render-passed':
			'ready/input/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'owner-render-passed/stale': 'ready/input/queued/awaiting-answer | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/form/reporting': {
		'value-input-changed':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[]}} | []',
		'value-input-changed/undefined': 'ready/form/reporting | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting | ignored | {} | []',
		'readonly-input-changed': 'ready/form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting | ignored | {} | []',
		'initialised/start': 'ready/form/reporting | ignored | {} | []',
		'start-changed': 'ready/form/reporting | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/reporting | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/held | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/form/reporting | ignored | {} | []',
		'form-change-registered': 'ready/form/reporting | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/reporting | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting | ignored | {} | []',
		'change-announced': 'ready/form/reporting | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting | ignored | {} | []',
		'change-governed': 'ready/form/reporting | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting | ignored | {} | []',
		'change-reported':
			'ready/form/resuming | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/form/resuming | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/form/reporting | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting | ignored | {} | []',
		'held-write-released': 'ready/form/reporting | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/reporting | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"}]',
	},
	'ready/input-and-form/reporting': {
		'value-input-changed':
			'ready/input-and-form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[]}} | []',
		'value-input-changed/undefined':
			'ready/form/reporting | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'default-value-input-changed': 'ready/input-and-form/reporting | ignored | {} | []',
		'disabled-input-changed': 'ready/input-and-form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/input-and-form/reporting | ignored | {} | []',
		'governor-disabled-changed': 'ready/input-and-form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/input-and-form/reporting | ignored | {} | []',
		'field-disabled-changed': 'ready/input-and-form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/input-and-form/reporting | ignored | {} | []',
		'readonly-input-changed': 'ready/input-and-form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/input-and-form/reporting | ignored | {} | []',
		'id-input-changed': 'ready/input-and-form/reporting | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input-and-form/reporting | ignored | {} | []',
		'initialised/start': 'ready/input-and-form/reporting | ignored | {} | []',
		'start-changed': 'ready/input-and-form/reporting | ignored | {} | []',
		'start-changed/start': 'ready/input-and-form/reporting | ignored | {} | []',
		rendered: 'ready/input-and-form/reporting | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input-and-form/reporting | ignored | {} | []',
		'label-resolved/none': 'ready/input-and-form/reporting | ignored | {} | []',
		'form-value-written':
			'ready/input-and-form/form-written/reporting/held | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/input-and-form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/input-and-form/reporting | ignored | {} | []',
		'form-change-registered': 'ready/input-and-form/reporting | accepted | {} | []',
		'form-touch-registered':
			'ready/input-and-form/reporting | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/input-and-form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-canceled/stale': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-announced': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-announced/stale': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed/vetoed': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed/repeated': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed/equal': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed/stale': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed/failed': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-governed/destroyed': 'ready/input-and-form/reporting | ignored | {} | []',
		'change-reported':
			'ready/input-and-form/resuming | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/input-and-form/resuming | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/input-and-form/reporting | ignored | {} | []',
		'queue-resumed': 'ready/input-and-form/reporting | ignored | {} | []',
		'waiting-change-due': 'ready/input-and-form/reporting | ignored | {} | []',
		'held-write-released': 'ready/input-and-form/reporting | ignored | {} | []',
		'program-value-set':
			'ready/input-and-form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		focused: 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input-and-form/reporting | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input-and-form/reporting | ignored | {} | []',
		'popup-opened': 'ready/input-and-form/reporting/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input-and-form/reporting | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input-and-form/reporting | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input-and-form/reporting | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input-and-form/reporting | ignored | {} | []',
		'field-render-passed': 'ready/input-and-form/reporting | ignored | {} | []',
		'field-render-passed/start': 'ready/input-and-form/reporting | ignored | {} | []',
		'owner-render-passed': 'ready/input-and-form/reporting | ignored | {} | []',
		'owner-render-passed/stale': 'ready/input-and-form/reporting | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"}]',
	},
	'ready/form/reporting/touches': {
		'value-input-changed':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[]}} | []',
		'value-input-changed/undefined': 'ready/form/reporting/touches | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting/touches | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting/touches | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting/touches | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting/touches | ignored | {} | []',
		'readonly-input-changed': 'ready/form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting/touches | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting/touches | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting/touches | ignored | {} | []',
		'initialised/start': 'ready/form/reporting/touches | ignored | {} | []',
		'start-changed': 'ready/form/reporting/touches | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting/touches | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting/touches | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/reporting/touches | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting/touches | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/held | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/form/reporting/touches | ignored | {} | []',
		'form-change-registered': 'ready/form/reporting/touches | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting/touches | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/reporting/touches | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting/touches | ignored | {} | []',
		'change-announced': 'ready/form/reporting/touches | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting/touches | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting/touches | ignored | {} | []',
		'change-reported':
			'ready/form/resuming | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"emit-touched"},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/form/resuming | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"emit-touched"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/form/reporting/touches | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting/touches | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting/touches | ignored | {} | []',
		'held-write-released': 'ready/form/reporting/touches | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":true},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/reporting/touches | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting/touches | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/touches/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting/touches | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting/touches | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting/touches | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting/touches | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting/touches | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting/touches | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting/touches | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting/touches | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"}]',
	},
	'ready/form/reporting/equal': {
		'value-input-changed':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[]}} | []',
		'value-input-changed/undefined': 'ready/form/reporting/equal | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting/equal | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting/equal | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting/equal | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting/equal | ignored | {} | []',
		'readonly-input-changed': 'ready/form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting/equal | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting/equal | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting/equal | ignored | {} | []',
		'initialised/start': 'ready/form/reporting/equal | ignored | {} | []',
		'start-changed': 'ready/form/reporting/equal | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting/equal | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting/equal | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/reporting/equal | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting/equal | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/held | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/form/reporting/equal | ignored | {} | []',
		'form-change-registered': 'ready/form/reporting/equal | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting/equal | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/reporting/equal | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting/equal | ignored | {} | []',
		'change-announced': 'ready/form/reporting/equal | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting/equal | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting/equal | ignored | {} | []',
		'change-reported':
			'ready/form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"equal"}]',
		'change-reported/failed':
			'ready/form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"}]',
		'change-reported/stale': 'ready/form/reporting/equal | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting/equal | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting/equal | ignored | {} | []',
		'held-write-released': 'ready/form/reporting/equal | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/reporting/equal | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting/equal | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/equal/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting/equal | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting/equal | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting/equal | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting/equal | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting/equal | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting/equal | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting/equal | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting/equal | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"}]',
	},
	'ready/form/reporting/held': {
		'value-input-changed':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'ready/form/reporting/held | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting/held | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting/held | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting/held | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting/held | ignored | {} | []',
		'readonly-input-changed': 'ready/form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting/held | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting/held | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting/held | ignored | {} | []',
		'initialised/start': 'ready/form/reporting/held | ignored | {} | []',
		'start-changed': 'ready/form/reporting/held | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting/held | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting/held | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/reporting/held | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting/held | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/held | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/form/reporting/held | ignored | {} | []',
		'form-change-registered': 'ready/form/reporting/held | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting/held | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/reporting/held | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting/held | ignored | {} | []',
		'change-announced': 'ready/form/reporting/held | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting/held | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting/held | ignored | {} | []',
		'change-reported':
			'ready/form/resuming/held | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":false},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"release-held-write"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/form/resuming/held | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":false},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"release-held-write"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/form/reporting/held | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting/held | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting/held | ignored | {} | []',
		'held-write-released': 'ready/form/reporting/held | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/reporting/held | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting/held | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/held/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting/held | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting/held | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting/held | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting/held | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting/held | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting/held | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting/held | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting/held | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"}]',
	},
	'ready/form/reporting/queued': {
		'value-input-changed':
			'ready/input-and-form/reporting/held-and-queued | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held-and-queued | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | []',
		'value-input-changed/undefined': 'ready/form/reporting/queued | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting/queued | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting/queued | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting/queued | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting/queued | ignored | {} | []',
		'readonly-input-changed': 'ready/form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting/queued | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting/queued | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting/queued | ignored | {} | []',
		'initialised/start': 'ready/form/reporting/queued | ignored | {} | []',
		'start-changed': 'ready/form/reporting/queued | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting/queued | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting/queued | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/reporting/queued | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting/queued | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/held-and-queued | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/form/reporting/queued | ignored | {} | []',
		'form-change-registered': 'ready/form/reporting/queued | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting/queued | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/reporting/queued | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting/queued | ignored | {} | []',
		'change-announced': 'ready/form/reporting/queued | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting/queued | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting/queued | ignored | {} | []',
		'change-reported':
			'ready/form/resuming/queued | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/form/resuming/queued | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/form/reporting/queued | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting/queued | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting/queued | ignored | {} | []',
		'held-write-released': 'ready/form/reporting/queued | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | []',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/reporting/queued | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting/queued | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/queued/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting/queued | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting/queued | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting/queued | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting/queued | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting/queued | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting/queued | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting/queued | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting/queued | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/form/reporting/disabled-since': {
		'value-input-changed':
			'ready/input-and-form/reporting/disabled-since | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/disabled-since | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[]}} | []',
		'value-input-changed/undefined': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'disabled-input-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'field-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'readonly-input-changed': 'ready/form/reporting/disabled-since | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting/disabled-since | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting/disabled-since | ignored | {} | []',
		'initialised/start': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'start-changed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting/disabled-since | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting/disabled-since | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/reporting/disabled-since | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/form/reporting/disabled-since | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/disabled-since | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'form-disabled-changed/off': 'ready/form/reporting | accepted | {"disabledByForm":false} | []',
		'form-change-registered': 'ready/form/reporting/disabled-since | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting/disabled-since | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/same': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/same-announced': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/disabled-since | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/clear-press': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/escape-key': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-proposed/asked':
			'ready/form/reporting/disabled-since | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'ready/form/reporting/disabled-since | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-announced': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'change-reported':
			'ready/form/resuming/untold | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"only","told":{"disabled":false,"readonly":false,"own":false,"role":"own"}},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/form/resuming/untold | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"only","told":{"disabled":false,"readonly":false,"own":false,"role":"own"}},"queued":[]}} | [{"type":"await-field-render"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'held-write-released': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/disabled-since | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[]}} | []',
		focused: 'ready/form/reporting/disabled-since | ignored | {} | []',
		'focused/pointer': 'ready/form/reporting/disabled-since | ignored | {} | []',
		blurred: 'ready/form/reporting/disabled-since | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/disabled-since/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting/disabled-since | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting/disabled-since | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"}]',
	},
	'ready/form/reporting/held-and-queued': {
		'value-input-changed':
			'ready/input-and-form/reporting/held-and-queued | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | []',
		'value-input-changed/same':
			'ready/input-and-form/reporting/held-and-queued | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
		'value-input-changed/undefined': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'default-value-input-changed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'disabled-input-changed': 'ready/form/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'governor-disabled-changed': 'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'field-disabled-changed': 'ready/form/disabled/field | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'readonly-input-changed': 'ready/form/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'id-input-changed': 'ready/form/reporting/held-and-queued | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'initialised/start': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'start-changed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'start-changed/start': 'ready/form/reporting/held-and-queued | accepted | {"initialValue":true} | []',
		rendered: 'ready/form/reporting/held-and-queued | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'label-resolved/none': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'form-value-written':
			'ready/form/form-written/reporting/held-and-queued | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | [{"type":"relay-form-written","value":true}]',
		'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'form-change-registered': 'ready/form/reporting/held-and-queued | accepted | {} | []',
		'form-touch-registered':
			'ready/form/reporting/held-and-queued | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":false},"queued":[{"value":false,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-canceled/stale': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-announced': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-announced/stale': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed/vetoed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed/repeated': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed/equal': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed/stale': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed/failed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-governed/destroyed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'change-reported':
			'ready/form/resuming/held | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":false},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | [{"type":"await-field-render"},{"type":"release-held-write"},{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/failed':
			'ready/form/resuming/held | accepted | {"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":false},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | [{"type":"await-field-render"},{"type":"release-held-write"},{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
		'change-reported/stale': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'queue-resumed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'waiting-change-due': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'held-write-released': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'program-value-set':
			'ready/form/reporting/held-and-queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"own"},"held":{"kind":"value","value":true},"queued":[{"value":false,"reason":"keyboard","cause":"second"}]}} | []',
		focused: 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/form/reporting/held-and-queued | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'popup-opened': 'ready/form/reporting/held-and-queued/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'popup-closed/escape-key': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'popup-closed/outside-press': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'popup-closed/focus-out': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'field-render-passed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'field-render-passed/start': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'owner-render-passed': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		'owner-render-passed/stale': 'ready/form/reporting/held-and-queued | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"destroyed"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/resuming': {
		'value-input-changed':
			'ready/input/resuming | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/resuming | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/resuming | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/resuming | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/resuming | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/resuming | ignored | {} | []',
		'id-input-changed': 'ready/resuming | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming | ignored | {} | []',
		'initialised/start': 'ready/resuming | ignored | {} | []',
		'start-changed': 'ready/resuming | ignored | {} | []',
		'start-changed/start': 'ready/resuming | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/resuming | ignored | {} | []',
		'label-resolved/none': 'ready/resuming | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/resuming | ignored | {} | []',
		'form-change-registered':
			'ready/form/resuming | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming | ignored | {} | []',
		'change-proposed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/resuming | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming | ignored | {} | []',
		'change-announced': 'ready/resuming | ignored | {} | []',
		'change-announced/stale': 'ready/resuming | ignored | {} | []',
		'change-governed': 'ready/resuming | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming | ignored | {} | []',
		'change-governed/equal': 'ready/resuming | ignored | {} | []',
		'change-governed/stale': 'ready/resuming | ignored | {} | []',
		'change-governed/failed': 'ready/resuming | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming | ignored | {} | []',
		'change-reported': 'ready/resuming | ignored | {} | []',
		'change-reported/failed': 'ready/resuming | ignored | {} | []',
		'change-reported/stale': 'ready/resuming | ignored | {} | []',
		'queue-resumed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'waiting-change-due': 'ready/resuming | ignored | {} | []',
		'held-write-released': 'ready/resuming | ignored | {} | []',
		'program-value-set':
			'ready/resuming | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/resuming | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming | ignored | {} | []',
		'popup-opened': 'ready/resuming/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming | ignored | {} | []',
		'field-render-passed': 'ready/resuming | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming | ignored | {} | []',
		'owner-render-passed': 'ready/resuming | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/resuming/held': {
		'value-input-changed':
			'ready/input/resuming | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | []',
		'value-input-changed/undefined': 'ready/resuming/held | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming/held | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/resuming/held | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/resuming/held | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/resuming/held | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/resuming/held | ignored | {} | []',
		'id-input-changed': 'ready/resuming/held | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming/held | ignored | {} | []',
		'initialised/start': 'ready/resuming/held | ignored | {} | []',
		'start-changed': 'ready/resuming/held | ignored | {} | []',
		'start-changed/start': 'ready/resuming/held | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming/held | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/resuming/held | ignored | {} | []',
		'label-resolved/none': 'ready/resuming/held | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/resuming/held | ignored | {} | []',
		'form-change-registered':
			'ready/form/resuming/held | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming/held | ignored | {} | []',
		'change-proposed':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/resuming/held | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming/held | ignored | {} | []',
		'change-announced': 'ready/resuming/held | ignored | {} | []',
		'change-announced/stale': 'ready/resuming/held | ignored | {} | []',
		'change-governed': 'ready/resuming/held | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming/held | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming/held | ignored | {} | []',
		'change-governed/equal': 'ready/resuming/held | ignored | {} | []',
		'change-governed/stale': 'ready/resuming/held | ignored | {} | []',
		'change-governed/failed': 'ready/resuming/held | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming/held | ignored | {} | []',
		'change-reported': 'ready/resuming/held | ignored | {} | []',
		'change-reported/failed': 'ready/resuming/held | ignored | {} | []',
		'change-reported/stale': 'ready/resuming/held | ignored | {} | []',
		'queue-resumed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'waiting-change-due': 'ready/resuming/held | ignored | {} | []',
		'held-write-released':
			'ready/resuming | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'program-value-set':
			'ready/resuming | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/resuming/held | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming/held | ignored | {} | []',
		'popup-opened': 'ready/resuming/held/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming/held | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming/held | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming/held | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming/held | ignored | {} | []',
		'field-render-passed': 'ready/resuming/held | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming/held | ignored | {} | []',
		'owner-render-passed': 'ready/resuming/held | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming/held | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/input-and-form/resuming/held': {
		'value-input-changed':
			'ready/input-and-form/resuming | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input-and-form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | []',
		'value-input-changed/undefined':
			'ready/form/resuming/held | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'default-value-input-changed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'disabled-input-changed':
			'ready/input-and-form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'governor-disabled-changed':
			'ready/input-and-form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'field-disabled-changed':
			'ready/input-and-form/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'readonly-input-changed':
			'ready/input-and-form/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'id-input-changed': 'ready/input-and-form/resuming/held | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/input-and-form/resuming/held | ignored | {} | []',
		'initialised/start': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'start-changed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'start-changed/start': 'ready/input-and-form/resuming/held | ignored | {} | []',
		rendered: 'ready/input-and-form/resuming/held | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/input-and-form/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'label-resolved/none': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'form-value-written':
			'ready/input-and-form/form-written/resuming | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/input-and-form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'form-change-registered': 'ready/input-and-form/resuming/held | accepted | {} | []',
		'form-touch-registered':
			'ready/input-and-form/resuming/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":"onTouched"}} | []',
		'change-proposed':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-canceled/stale': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-announced': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-announced/stale': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed/vetoed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed/repeated': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed/equal': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed/stale': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed/failed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-governed/destroyed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-reported': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-reported/failed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'change-reported/stale': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'queue-resumed': 'ready/input-and-form | accepted | {"pending":{"kind":"none"}} | []',
		'waiting-change-due': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'held-write-released':
			'ready/input-and-form/resuming | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'program-value-set':
			'ready/input-and-form/resuming | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/input-and-form/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/input-and-form/resuming/held | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'popup-opened': 'ready/input-and-form/resuming/held/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'popup-closed/escape-key': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'popup-closed/outside-press': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'popup-closed/focus-out': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'field-render-passed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'field-render-passed/start': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'owner-render-passed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		'owner-render-passed/stale': 'ready/input-and-form/resuming/held | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/resuming/untold': {
		'value-input-changed':
			'ready/input/resuming/untold | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming/untold | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/resuming/untold | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming/untold | ignored | {} | []',
		'disabled-input-changed': 'ready/resuming/untold | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/resuming/untold | ignored | {} | []',
		'governor-disabled-changed': 'ready/resuming/untold | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/resuming/untold | ignored | {} | []',
		'field-disabled-changed': 'ready/resuming/untold | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/resuming/untold | ignored | {} | []',
		'readonly-input-changed': 'ready/resuming/untold | ignored | {} | []',
		'readonly-input-changed/off': 'ready/resuming/untold | accepted | {"readonly":false} | []',
		'id-input-changed': 'ready/resuming/untold | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming/untold | ignored | {} | []',
		'initialised/start': 'ready/resuming/untold | ignored | {} | []',
		'start-changed': 'ready/resuming/untold | ignored | {} | []',
		'start-changed/start': 'ready/resuming/untold | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming/untold | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/resuming/untold | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/resuming/untold | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/resuming/untold | ignored | {} | []',
		'label-resolved/none': 'ready/resuming/untold | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming/untold | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed': 'ready/resuming/untold | ignored | {} | []',
		'form-disabled-changed/off': 'ready/resuming/untold-readonly | accepted | {"disabledByForm":false} | []',
		'form-change-registered':
			'ready/form/resuming/untold | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/same': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/same-announced': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/same-reported':
			'ready/resuming/untold | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/clear-press': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/escape-key': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/resuming/untold | ignored | {} | []',
		'change-proposed/asked': 'ready/resuming/untold | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'ready/resuming/untold | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/resuming/untold | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming/untold | ignored | {} | []',
		'change-announced': 'ready/resuming/untold | ignored | {} | []',
		'change-announced/stale': 'ready/resuming/untold | ignored | {} | []',
		'change-governed': 'ready/resuming/untold | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming/untold | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming/untold | ignored | {} | []',
		'change-governed/equal': 'ready/resuming/untold | ignored | {} | []',
		'change-governed/stale': 'ready/resuming/untold | ignored | {} | []',
		'change-governed/failed': 'ready/resuming/untold | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming/untold | ignored | {} | []',
		'change-reported': 'ready/resuming/untold | ignored | {} | []',
		'change-reported/failed': 'ready/resuming/untold | ignored | {} | []',
		'change-reported/stale': 'ready/resuming/untold | ignored | {} | []',
		'queue-resumed':
			'ready/resuming/untold-readonly | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"only","told":{"disabled":true,"readonly":false,"own":true,"role":"own"}},"queued":[]}} | [{"type":"resume-queue"},{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'waiting-change-due': 'ready/resuming/untold | ignored | {} | []',
		'held-write-released': 'ready/resuming/untold | ignored | {} | []',
		'program-value-set':
			'ready/resuming/untold | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/resuming/untold | ignored | {} | []',
		'focused/pointer': 'ready/resuming/untold | ignored | {} | []',
		blurred: 'ready/resuming/untold | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming/untold | ignored | {} | []',
		'popup-opened': 'ready/resuming/untold/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming/untold | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming/untold | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming/untold | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming/untold | ignored | {} | []',
		'field-render-passed': 'ready/resuming/untold | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming/untold | ignored | {} | []',
		'owner-render-passed': 'ready/resuming/untold | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming/untold | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/resuming/queued': {
		'value-input-changed':
			'ready/input/resuming/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/resuming/queued | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming/queued | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/resuming/queued | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/resuming/queued | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/resuming/queued | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/resuming/queued | ignored | {} | []',
		'id-input-changed': 'ready/resuming/queued | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming/queued | ignored | {} | []',
		'initialised/start': 'ready/resuming/queued | ignored | {} | []',
		'start-changed': 'ready/resuming/queued | ignored | {} | []',
		'start-changed/start': 'ready/resuming/queued | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming/queued | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/resuming/queued | ignored | {} | []',
		'label-resolved/none': 'ready/resuming/queued | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming/queued | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/resuming/queued | ignored | {} | []',
		'form-change-registered':
			'ready/form/resuming/queued | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming/queued | ignored | {} | []',
		'change-proposed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/resuming/queued | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming/queued | ignored | {} | []',
		'change-announced': 'ready/resuming/queued | ignored | {} | []',
		'change-announced/stale': 'ready/resuming/queued | ignored | {} | []',
		'change-governed': 'ready/resuming/queued | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming/queued | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming/queued | ignored | {} | []',
		'change-governed/equal': 'ready/resuming/queued | ignored | {} | []',
		'change-governed/stale': 'ready/resuming/queued | ignored | {} | []',
		'change-governed/failed': 'ready/resuming/queued | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming/queued | ignored | {} | []',
		'change-reported': 'ready/resuming/queued | ignored | {} | []',
		'change-reported/failed': 'ready/resuming/queued | ignored | {} | []',
		'change-reported/stale': 'ready/resuming/queued | ignored | {} | []',
		'queue-resumed':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"answer-waiting-change"},{"type":"resume-queue"}]',
		'waiting-change-due': 'ready/resuming/queued | ignored | {} | []',
		'held-write-released': 'ready/resuming/queued | ignored | {} | []',
		'program-value-set':
			'ready/resuming/queued | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/resuming/queued | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming/queued | ignored | {} | []',
		'popup-opened': 'ready/resuming/queued/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming/queued | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming/queued | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming/queued | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming/queued | ignored | {} | []',
		'field-render-passed': 'ready/resuming/queued | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming/queued | ignored | {} | []',
		'owner-render-passed': 'ready/resuming/queued | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming/queued | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"refused"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/resuming/answering': {
		'value-input-changed':
			'ready/input/resuming/answering | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming/answering | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/resuming/answering | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming/answering | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/resuming/answering | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/resuming/answering | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/resuming/answering | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/resuming/answering | ignored | {} | []',
		'id-input-changed': 'ready/resuming/answering | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming/answering | ignored | {} | []',
		'initialised/start': 'ready/resuming/answering | ignored | {} | []',
		'start-changed': 'ready/resuming/answering | ignored | {} | []',
		'start-changed/start': 'ready/resuming/answering | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming/answering | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/resuming/answering | ignored | {} | []',
		'label-resolved/none': 'ready/resuming/answering | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming/answering | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/resuming/answering | ignored | {} | []',
		'form-change-registered':
			'ready/form/resuming/answering | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming/answering | ignored | {} | []',
		'change-proposed':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/resuming/answering | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming/answering | ignored | {} | []',
		'change-announced': 'ready/resuming/answering | ignored | {} | []',
		'change-announced/stale': 'ready/resuming/answering | ignored | {} | []',
		'change-governed': 'ready/resuming/answering | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming/answering | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming/answering | ignored | {} | []',
		'change-governed/equal': 'ready/resuming/answering | ignored | {} | []',
		'change-governed/stale': 'ready/resuming/answering | ignored | {} | []',
		'change-governed/failed': 'ready/resuming/answering | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming/answering | ignored | {} | []',
		'change-reported': 'ready/resuming/answering | ignored | {} | []',
		'change-reported/failed': 'ready/resuming/answering | ignored | {} | []',
		'change-reported/stale': 'ready/resuming/answering | ignored | {} | []',
		'queue-resumed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		'waiting-change-due':
			'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"keyboard","cause":"second","queued":[{"value":false,"reason":"input-clear","cause":"third"}]},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"reason":"keyboard","cause":"second"}]',
		'held-write-released': 'ready/resuming/answering | ignored | {} | []',
		'program-value-set':
			'ready/resuming/answering | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/resuming/answering | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming/answering | ignored | {} | []',
		'popup-opened': 'ready/resuming/answering/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming/answering | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming/answering | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming/answering | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming/answering | ignored | {} | []',
		'field-render-passed': 'ready/resuming/answering | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming/answering | ignored | {} | []',
		'owner-render-passed': 'ready/resuming/answering | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming/answering | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"refused"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/resuming/answering-same': {
		'value-input-changed':
			'ready/input/resuming/answering-same | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming/answering-same | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/resuming/answering-same | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming/answering-same | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'disabled-input-changed/off': 'ready/resuming/answering-same | ignored | {} | []',
		'governor-disabled-changed':
			'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'governor-disabled-changed/off': 'ready/resuming/answering-same | ignored | {} | []',
		'field-disabled-changed':
			'ready/disabled/field | accepted | {"disabledByField":true} | [{"type":"relay-disabled","disabled":true}]',
		'field-disabled-changed/off': 'ready/resuming/answering-same | ignored | {} | []',
		'readonly-input-changed':
			'ready/readonly | accepted | {"readonly":true} | [{"type":"relay-readonly","readonly":true}]',
		'readonly-input-changed/off': 'ready/resuming/answering-same | ignored | {} | []',
		'id-input-changed': 'ready/resuming/answering-same | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming/answering-same | ignored | {} | []',
		'initialised/start': 'ready/resuming/answering-same | ignored | {} | []',
		'start-changed': 'ready/resuming/answering-same | ignored | {} | []',
		'start-changed/start': 'ready/resuming/answering-same | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming/answering-same | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":false}]',
		'label-resolved/other':
			'ready/labelled | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":false}]',
		'label-resolved/field': 'ready/resuming/answering-same | ignored | {} | []',
		'label-resolved/none': 'ready/resuming/answering-same | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming/answering-same | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true},{"type":"report-field-disabled","disabled":true}]',
		'form-disabled-changed/off': 'ready/resuming/answering-same | ignored | {} | []',
		'form-change-registered':
			'ready/form/resuming/answering-same | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming/answering-same | ignored | {} | []',
		'change-proposed':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
		'change-proposed/same':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-announced':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
		'change-proposed/same-reported':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-proposed/item-press':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
		'change-proposed/clear-press':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
		'change-proposed/escape-key':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
		'change-proposed/chip-remove-press':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
		'change-proposed/asked':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click"}]}} | []',
		'change-proposed/same/asked':
			'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
		'change-canceled': 'ready/resuming/answering-same | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming/answering-same | ignored | {} | []',
		'change-announced': 'ready/resuming/answering-same | ignored | {} | []',
		'change-announced/stale': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed/equal': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed/stale': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed/failed': 'ready/resuming/answering-same | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming/answering-same | ignored | {} | []',
		'change-reported': 'ready/resuming/answering-same | ignored | {} | []',
		'change-reported/failed': 'ready/resuming/answering-same | ignored | {} | []',
		'change-reported/stale': 'ready/resuming/answering-same | ignored | {} | []',
		'queue-resumed':
			'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		'waiting-change-due':
			'ready/resuming/queued | ignored | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"settle-proposal","outcome":"equal"}]',
		'held-write-released': 'ready/resuming/answering-same | ignored | {} | []',
		'program-value-set':
			'ready/resuming/answering-same | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/resuming/answering-same | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming/answering-same | ignored | {} | []',
		'popup-opened': 'ready/resuming/answering-same/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming/answering-same | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming/answering-same | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming/answering-same | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming/answering-same | ignored | {} | []',
		'field-render-passed': 'ready/resuming/answering-same | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming/answering-same | ignored | {} | []',
		'owner-render-passed': 'ready/resuming/answering-same | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming/answering-same | ignored | {} | []',
		destroyed:
			'destroyed | accepted | {"kind":"destroyed"} | [{"type":"settle-proposal","outcome":"refused"},{"type":"settle-proposal","outcome":"refused"}]',
	},
	'ready/resuming/untold-readonly': {
		'value-input-changed':
			'ready/input/resuming/untold-readonly | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		'value-input-changed/same':
			'ready/input/resuming/untold-readonly | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
		'value-input-changed/undefined': 'ready/resuming/untold-readonly | ignored | {} | []',
		'default-value-input-changed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'disabled-input-changed': 'ready/resuming/untold-readonly | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/resuming/untold-readonly | ignored | {} | []',
		'governor-disabled-changed': 'ready/resuming/untold-readonly | accepted | {"disabledByGovernor":true} | []',
		'governor-disabled-changed/off': 'ready/resuming/untold-readonly | ignored | {} | []',
		'field-disabled-changed': 'ready/resuming/untold-readonly | accepted | {"disabledByField":true} | []',
		'field-disabled-changed/off': 'ready/resuming/untold-readonly | ignored | {} | []',
		'readonly-input-changed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'readonly-input-changed/off': 'ready/resuming/untold-readonly | accepted | {"readonly":false} | []',
		'id-input-changed': 'ready/resuming/untold-readonly | accepted | {} | [{"type":"await-render"}]',
		initialised: 'ready/resuming/untold-readonly | ignored | {} | []',
		'initialised/start': 'ready/resuming/untold-readonly | ignored | {} | []',
		'start-changed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'start-changed/start': 'ready/resuming/untold-readonly | accepted | {"value":true,"initialValue":true} | []',
		rendered: 'ready/resuming/untold-readonly | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved':
			'ready/resuming/untold-readonly | accepted | {"label":{"kind":"marked","id":"label-1","generated":true}} | [{"type":"assign-label-id","id":"label-1"},{"type":"mark-label","id":"label-1","disabled":true}]',
		'label-resolved/other':
			'ready/resuming/untold-readonly | accepted | {"label":{"kind":"marked","id":"label-2","generated":false}} | [{"type":"mark-label","id":"label-2","disabled":true}]',
		'label-resolved/field': 'ready/resuming/untold-readonly | ignored | {} | []',
		'label-resolved/none': 'ready/resuming/untold-readonly | ignored | {} | []',
		'form-value-written':
			'ready/form-written/resuming/untold-readonly | accepted | {"value":true,"formWrite":{"kind":"seen"},"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
		'form-disabled-changed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'form-disabled-changed/off': 'ready/resuming/untold | accepted | {"disabledByForm":false} | []',
		'form-change-registered':
			'ready/form/resuming/untold-readonly | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
		'form-touch-registered': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/same': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/same-announced': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/same-reported':
			'ready/resuming/untold-readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/clear-press': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/escape-key': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/chip-remove-press': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-proposed/asked':
			'ready/resuming/untold-readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked':
			'ready/resuming/untold-readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-canceled/stale': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-announced': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-announced/stale': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed/vetoed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed/repeated': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed/equal': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed/stale': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed/failed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-governed/destroyed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-reported': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-reported/failed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'change-reported/stale': 'ready/resuming/untold-readonly | ignored | {} | []',
		'queue-resumed':
			'ready/disabled | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"relay-readonly","readonly":true}]',
		'waiting-change-due': 'ready/resuming/untold-readonly | ignored | {} | []',
		'held-write-released': 'ready/resuming/untold-readonly | ignored | {} | []',
		'program-value-set':
			'ready/resuming/untold-readonly | accepted | {"value":true,"fieldReport":{"kind":"awaiting-render"}} | [{"type":"await-field-render"},{"type":"relay-value","value":true,"source":"written"}]',
		focused: 'ready/resuming/untold-readonly | ignored | {} | []',
		'focused/pointer': 'ready/resuming/untold-readonly | ignored | {} | []',
		blurred: 'ready/resuming/untold-readonly | ignored | {} | [{"type":"report-field-blurred"}]',
		'focus-lost': 'ready/resuming/untold-readonly | ignored | {} | []',
		'popup-opened': 'ready/resuming/untold-readonly/popup-open | accepted | {"popup":"open"} | []',
		'popup-closed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'popup-closed/escape-key': 'ready/resuming/untold-readonly | ignored | {} | []',
		'popup-closed/outside-press': 'ready/resuming/untold-readonly | ignored | {} | []',
		'popup-closed/focus-out': 'ready/resuming/untold-readonly | ignored | {} | []',
		'field-render-passed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'field-render-passed/start': 'ready/resuming/untold-readonly | ignored | {} | []',
		'owner-render-passed': 'ready/resuming/untold-readonly | ignored | {} | []',
		'owner-render-passed/stale': 'ready/resuming/untold-readonly | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'value-input-changed': 'destroyed | ignored | {} | []',
		'value-input-changed/same': 'destroyed | ignored | {} | []',
		'value-input-changed/undefined': 'destroyed | ignored | {} | []',
		'default-value-input-changed': 'destroyed | ignored | {} | []',
		'disabled-input-changed': 'destroyed | ignored | {} | []',
		'disabled-input-changed/off': 'destroyed | ignored | {} | []',
		'governor-disabled-changed': 'destroyed | ignored | {} | []',
		'governor-disabled-changed/off': 'destroyed | ignored | {} | []',
		'field-disabled-changed': 'destroyed | ignored | {} | []',
		'field-disabled-changed/off': 'destroyed | ignored | {} | []',
		'readonly-input-changed': 'destroyed | ignored | {} | []',
		'readonly-input-changed/off': 'destroyed | ignored | {} | []',
		'id-input-changed': 'destroyed | ignored | {} | []',
		initialised: 'destroyed | ignored | {} | []',
		'initialised/start': 'destroyed | ignored | {} | []',
		'start-changed': 'destroyed | ignored | {} | []',
		'start-changed/start': 'destroyed | ignored | {} | []',
		rendered: 'destroyed | ignored | {} | []',
		'label-resolved': 'destroyed | ignored | {} | []',
		'label-resolved/other': 'destroyed | ignored | {} | []',
		'label-resolved/field': 'destroyed | ignored | {} | []',
		'label-resolved/none': 'destroyed | ignored | {} | []',
		'form-value-written': 'destroyed | ignored | {} | []',
		'form-disabled-changed': 'destroyed | ignored | {} | []',
		'form-disabled-changed/off': 'destroyed | ignored | {} | []',
		'form-change-registered': 'destroyed | ignored | {} | []',
		'form-touch-registered': 'destroyed | ignored | {} | []',
		'change-proposed': 'destroyed | ignored | {} | []',
		'change-proposed/same': 'destroyed | ignored | {} | []',
		'change-proposed/same-announced': 'destroyed | ignored | {} | []',
		'change-proposed/same-reported': 'destroyed | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/item-press': 'destroyed | ignored | {} | []',
		'change-proposed/clear-press': 'destroyed | ignored | {} | []',
		'change-proposed/escape-key': 'destroyed | ignored | {} | []',
		'change-proposed/chip-remove-press': 'destroyed | ignored | {} | []',
		'change-proposed/asked': 'destroyed | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-proposed/same/asked': 'destroyed | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
		'change-canceled': 'destroyed | ignored | {} | []',
		'change-canceled/stale': 'destroyed | ignored | {} | []',
		'change-announced': 'destroyed | ignored | {} | []',
		'change-announced/stale': 'destroyed | ignored | {} | []',
		'change-governed': 'destroyed | ignored | {} | []',
		'change-governed/vetoed': 'destroyed | ignored | {} | []',
		'change-governed/repeated': 'destroyed | ignored | {} | []',
		'change-governed/equal': 'destroyed | ignored | {} | []',
		'change-governed/stale': 'destroyed | ignored | {} | []',
		'change-governed/failed': 'destroyed | ignored | {} | []',
		'change-governed/destroyed': 'destroyed | ignored | {} | []',
		'change-reported': 'destroyed | ignored | {} | []',
		'change-reported/failed': 'destroyed | ignored | {} | []',
		'change-reported/stale': 'destroyed | ignored | {} | []',
		'queue-resumed': 'destroyed | ignored | {} | []',
		'waiting-change-due': 'destroyed | ignored | {} | []',
		'held-write-released': 'destroyed | ignored | {} | []',
		'program-value-set': 'destroyed | ignored | {} | []',
		focused: 'destroyed | ignored | {} | []',
		'focused/pointer': 'destroyed | ignored | {} | []',
		blurred: 'destroyed | ignored | {} | []',
		'focus-lost': 'destroyed | ignored | {} | []',
		'popup-opened': 'destroyed | ignored | {} | []',
		'popup-closed': 'destroyed | ignored | {} | []',
		'popup-closed/escape-key': 'destroyed | ignored | {} | []',
		'popup-closed/outside-press': 'destroyed | ignored | {} | []',
		'popup-closed/focus-out': 'destroyed | ignored | {} | []',
		'field-render-passed': 'destroyed | ignored | {} | []',
		'field-render-passed/start': 'destroyed | ignored | {} | []',
		'owner-render-passed': 'destroyed | ignored | {} | []',
		'owner-render-passed/stale': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const typed = source.indexOf(`export type ${union}`);
	const start = typed === -1 ? source.indexOf(`export interface ${union}`) : typed;
	if (start === -1) throw new Error(`${union} is not declared in brn-form-control-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('form control transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let ownerKinds: string[] = [];
		let answerKinds: string[] = [];
		let focusKinds: string[] = [];
		let pendingKinds: string[] = [];
		let labelKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('form-control-next/src/lib/model/brn-form-control-model.ts');
			stateKinds = [
				...declared(source, 'BrnFormControlState', 'kind'),
				...declared(source, 'BrnFormControlConfiguring', 'kind'),
				...declared(source, 'BrnFormControlReady', 'kind'),
			].sort();
			ownerKinds = declared(source, 'BrnFormControlOwner<', 'kind');
			answerKinds = declared(source, 'BrnFormControlOwnerAnswer', 'kind');
			focusKinds = declared(source, 'BrnFormControlFocus', 'kind');
			pendingKinds = declared(source, 'BrnFormControlPending', 'kind');
			labelKinds = declared(source, 'BrnFormControlLabel =', 'kind');
			eventTypes = declared(source, 'BrnFormControlEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, and for every owner in both kinds that have one', () => {
			const rows = Object.keys(table);
			expect(stateKinds).toEqual(['configuring', 'destroyed', 'ready']);
			for (const kind of stateKinds) expect(rows).toContain(kind);
			expect(ownerKinds).toEqual(['form', 'input', 'input-and-form', 'self']);
			for (const owner of ownerKinds.filter((kind) => kind !== 'self')) {
				expect(rows).toContain(`configuring/${owner}`);
				expect(rows).toContain(`ready/${owner}`);
				expect(rows).toContain(`ready/${owner}/announcing`);
			}
			expect(answerKinds).toEqual(['awaited', 'settled']);
			expect(rows).toContain('ready/input/awaiting-answer');
		});

		it('has a row for every focus kind, every pending kind and every label kind', () => {
			const rows = Object.keys(table);
			expect(focusKinds).toEqual(['blurred', 'focused']);
			expect(rows).toContain('ready/focused');
			expect(rows).toContain('ready/form/focused');
			expect(rows).toContain('ready/form/disabled');
			expect(rows).toContain('ready/popup-open');
			expect(rows).toContain('ready/focused/popup-open');
			expect(rows).toContain('ready/form/focused/popup-open');
			expect(pendingKinds).toEqual(['announcing', 'governing', 'none', 'reporting', 'resuming']);
			expect(rows).toContain('ready/announcing');
			expect(rows).toContain('ready/queued');
			expect(rows).toContain('ready/governing');
			expect(rows).toContain('ready/governing/queued');
			expect(rows).toContain('ready/form/reporting');
			expect(rows).toContain('ready/form/reporting/held');
			expect(rows).toContain('ready/form/reporting/queued');
			expect(rows).toContain('ready/form/reporting/equal');
			expect(rows).toContain('ready/form/reporting/held-and-queued');
			expect(rows).toContain('ready/resuming');
			expect(rows).toContain('ready/resuming/queued');
			expect(rows).toContain('ready/resuming/held');
			expect(rows).toContain('ready/input-and-form/resuming/held');
			expect(rows).toContain('ready/resuming/untold');
			expect(rows).toContain('ready/resuming/answering');
			expect(labelKinds).toEqual(['marked', 'none']);
			expect(rows).toContain('ready/labelled');
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('a change, from proposal to value', () => {
	test('a controlled control keeps its value until the input brings the announced one', () => {
		const proposed = nextBrnFormControlState(
			{ ...ready, owner: { kind: 'input', answer: { kind: 'settled' } } },
			{ type: 'change-proposed', value: true, reason: 'input-change', cause: 'click', settle: null },
			context,
		);
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, context);
		expect(announced.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		const brought = nextBrnFormControlState(announced.state, { type: 'value-input-changed', value: true }, context);
		expect(brought.state).toMatchObject({ value: true });
		expect(brought.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'relay-value', value: true, source: 'written' },
		]);
	});

	test('a canceled proposal is not applied when its announcement ends, and a late cancel changes nothing', () => {
		const proposed = nextBrnFormControlState(
			ready,
			{ type: 'change-proposed', value: true, reason: 'none', cause: 'program', settle: null },
			context,
		);
		const canceled = nextBrnFormControlState(proposed.state, { type: 'change-canceled', id: 1 }, context);
		const announced = nextBrnFormControlState(canceled.state, { type: 'change-announced', id: 1 }, context);
		expect(announced.state).toMatchObject({ value: false });
		expect(announced.result.decision).toBe('ignored');

		const applied = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, context);
		const late = nextBrnFormControlState(applied.state, { type: 'change-canceled', id: 1 }, context);
		expect(late.state).toMatchObject({ value: true });
		expect(late.result.decision).toBe('ignored');
	});

	test('a proposal made during an announcement is announced on its own, after the first one ended', () => {
		const first = nextBrnFormControlState(
			ready,
			{ type: 'change-proposed', value: true, reason: 'input-paste', cause: 'first', settle: null },
			context,
		);
		const second = nextBrnFormControlState(
			first.state,
			{ type: 'change-proposed', value: false, reason: 'keyboard', cause: 'second', settle: null },
			context,
		);
		expect(second.commands).toEqual([]);
		const ended = reportedAfter(second.state, { type: 'change-announced', id: 1 }, context);
		expect(ended.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'emit-change', value: true },
			{ type: 'relay-value', value: true, source: 'proposed' },
			{ type: 'announce-change', id: 2, value: false, reason: 'keyboard', cause: 'second' },
		]);
		const settled = nextBrnFormControlState(ended.state, { type: 'change-announced', id: 2 }, context);
		expect(settled.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		expect(settled.commands).toEqual([
			{ type: 'emit-change', value: false },
			{ type: 'relay-value', value: false, source: 'proposed' },
		]);
	});

	test('a queued proposal is dropped when the control was disabled before its turn', () => {
		const first = nextBrnFormControlState(
			ready,
			{ type: 'change-proposed', value: true, reason: 'input-paste', cause: 'first', settle: null },
			context,
		);
		const second = nextBrnFormControlState(
			first.state,
			{ type: 'change-proposed', value: false, reason: 'keyboard', cause: 'second', settle: null },
			context,
		);
		const disabled = nextBrnFormControlState(second.state, { type: 'disabled-input-changed', disabled: true }, context);
		const ended = reportedAfter(disabled.state, { type: 'change-announced', id: 1 }, context);
		expect(ended.state).toMatchObject({ value: true, pending: { kind: 'none' } });
		expect(ended.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'emit-change', value: true },
			{ type: 'relay-value', value: true, source: 'proposed' },
		]);
	});
});

describe('the value a control starts with', () => {
	test('the value the form wrote first is kept when the default arrives after it', () => {
		const written = nextBrnFormControlState(configuring, { type: 'form-value-written', value: true }, context);
		const bound = nextBrnFormControlState(
			written.state,
			{ type: 'form-change-registered', listener: CHANGE_LISTENER },
			context,
		);
		const defaulted = nextBrnFormControlState(
			bound.state,
			{ type: 'default-value-input-changed', value: false },
			context,
		);
		expect(defaulted.state).toMatchObject({ value: true, initialValue: true });
	});

	test('the controlled value wins over the default whichever arrives first', () => {
		const controlled = nextBrnFormControlState(configuring, { type: 'value-input-changed', value: false }, context);
		const first = nextBrnFormControlState(
			controlled.state,
			{ type: 'default-value-input-changed', value: true },
			context,
		);
		expect(first.state).toMatchObject({ value: false });
		const defaulted = nextBrnFormControlState(
			configuring,
			{ type: 'default-value-input-changed', value: true },
			context,
		);
		const second = nextBrnFormControlState(defaulted.state, { type: 'value-input-changed', value: false }, context);
		expect(second.state).toMatchObject({ value: false, initialValue: false });
	});

	test('the start value is fixed once the control is ready', () => {
		const started = nextBrnFormControlState(configuring, { type: 'initialised' }, context);
		const written = nextBrnFormControlState(started.state, { type: 'form-value-written', value: true }, context);
		expect(written.state).toMatchObject({ value: true, initialValue: false });
	});
});

describe('a control that is touched by a change', () => {
	const announcing = starts['ready/announcing'];

	test('a settled change touches the control and says so once', () => {
		const settled = nextBrnFormControlState(announcing, { type: 'change-announced', id: 1 }, touching);
		expect(settled.state).toMatchObject({ value: true, touched: true });
		expect(settled.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'emit-change', value: true },
			{ type: 'emit-touched' },
			{ type: 'relay-value', value: true, source: 'proposed' },
		]);
		const again = nextBrnFormControlState(
			{ ...announcing, touched: true },
			{ type: 'change-announced', id: 1 },
			touching,
		);
		expect(again.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'emit-change', value: true },
			{ type: 'relay-value', value: true, source: 'proposed' },
		]);
	});

	test('the touch listener of the form is left for the blur, so a form that updates on blur still does', () => {
		const bound = {
			...starts['ready/form/announcing'],
			owner: { ...starts['ready/form/announcing'].owner, touchListener: TOUCH_LISTENER },
		};
		const settled = reportedAfter(bound, { type: 'change-announced', id: 1 }, touching);
		expect(settled.commands).toEqual([
			{ type: 'report-change', id: 1, listener: CHANGE_LISTENER, value: true },
			{ type: 'await-field-render' },
			{ type: 'emit-change', value: true },
			{ type: 'emit-touched' },
			{ type: 'relay-value', value: true, source: 'proposed' },
		]);
		const left = nextBrnFormControlState(
			{ ...settled.state, focus: { kind: 'focused', visible: false } } as typeof bound,
			{ type: 'blurred' },
			touching,
		);
		expect(left.commands).toEqual([
			{ type: 'report-touched', listener: TOUCH_LISTENER },
			{ type: 'emit-touched' },
			{ type: 'report-field-blurred' },
		]);
	});

	test('a controlled value that does not take the change is still touched', () => {
		const settled = nextBrnFormControlState(
			starts['ready/input/announcing'],
			{ type: 'change-announced', id: 1 },
			touching,
		);
		expect(settled.state).toMatchObject({ value: false, touched: true });
	});

	test('a canceled change does not touch the control', () => {
		const canceled = nextBrnFormControlState(announcing, { type: 'change-canceled', id: 1 }, touching);
		expect(canceled.state).toMatchObject({ value: false, touched: false, pending: { kind: 'none' } });
		expect(canceled.commands).toEqual([]);
	});

	test('a control that is not touched by a change stays untouched', () => {
		const settled = nextBrnFormControlState(announcing, { type: 'change-announced', id: 1 }, context);
		expect(settled.state).toMatchObject({ value: true, touched: false });
		expect(settled.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'emit-change', value: true },
			{ type: 'relay-value', value: true, source: 'proposed' },
		]);
	});
});

describe('a control inside a disabled field', () => {
	const inDisabledField = { ...ready, disabledByField: true };

	it('refuses a proposed change, as it does when it is disabled itself', () => {
		const step = nextBrnFormControlState(
			inDisabledField,
			{ type: 'change-proposed', value: true, reason: 'none', cause: 'program', settle: null },
			context,
		);
		expect(step.result.decision).toBe('ignored');
		expect(step.commands).toEqual([]);
		expect(step.state).toBe(inDisabledField);
	});

	it('still takes a value written by the form or set by the program', () => {
		const written = nextBrnFormControlState(inDisabledField, { type: 'form-value-written', value: true }, context);
		expect(written.state).toMatchObject({ value: true });
		const set = nextBrnFormControlState(inDisabledField, { type: 'program-value-set', value: true }, context);
		expect(set.state).toMatchObject({ value: true });
	});

	it('relays the field disabled to its governor without reporting it as its own', () => {
		const step = nextBrnFormControlState(ready, { type: 'field-disabled-changed', disabled: true }, context);
		expect(step.commands).toEqual([{ type: 'relay-disabled', disabled: true }]);
	});

	it('takes the change again once the field is enabled', () => {
		const enabled = nextBrnFormControlState(
			inDisabledField,
			{ type: 'field-disabled-changed', disabled: false },
			context,
		);
		expect(enabled.commands).toEqual([{ type: 'relay-disabled', disabled: false }]);
		const step = nextBrnFormControlState(
			enabled.state,
			{ type: 'change-proposed', value: true, reason: 'none', cause: 'program', settle: null },
			context,
		);
		expect(step.result.decision).toBe('accepted');
	});
});
