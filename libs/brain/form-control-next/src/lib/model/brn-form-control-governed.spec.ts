import { describe, expect, test } from 'vitest';
import type { BrnFormControlContext } from './brn-form-control-model';
import { BRN_START_EMPTY } from './brn-form-control-start';
import { nextBrnFormControlState } from './brn-form-control-steps';
import {
	type ColumnName,
	columns,
	context,
	governedStart,
	outcomeOf,
	ready,
	reportedAfter,
	type Row,
	starts,
	type TestState,
} from './brn-form-control-table-fixture.test';
import {
	brnFormControlDisabled,
	brnFormControlValueGiven,
	brnGovernedDirty,
	brnGovernedValue,
} from './brn-form-control-views';

function governed(value: boolean, locked = false): BrnFormControlContext<boolean> {
	return { ...context, governance: { kind: 'governed', value, locked } };
}

const contexts = {
	governed: governed(false),
	'governed/pressed': governed(true),
	'governed/disabled': governed(false),
	'governed/locked': governed(false, true),
} satisfies Record<string, BrnFormControlContext<boolean>>;

function startOf(name: ContextName, row: Row): TestState {
	const start = governedStart(starts[row]);
	if (name !== 'governed/disabled') return start;
	switch (start.kind) {
		case 'destroyed': {
			return start;
		}
		case 'configuring':
		case 'ready': {
			return { ...start, disabledByGovernor: true };
		}
	}
}

type ContextName = keyof typeof contexts;

const table: Record<ContextName, Partial<Record<Row, Partial<Record<ColumnName, string>>>>> = {
	governed: {
		configuring: {
			'value-input-changed':
				'configuring/input | accepted | {"value":true,"initialValue":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'configuring/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'configuring | ignored | {} | []',
			'default-value-input-changed':
				'configuring | accepted | {"value":true,"initialValue":true} | [{"type":"relay-value","value":true,"source":"written"}]',
			'disabled-input-changed':
				'configuring | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'configuring | ignored | {} | []',
			'governor-disabled-changed':
				'configuring | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'configuring/form-written | accepted | {"value":true,"initialValue":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'configuring | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'configuring | accepted | {"value":true,"initialValue":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
		ready: {
			'value-input-changed':
				'ready/input | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready | ignored | {} | []',
			'default-value-input-changed': 'ready | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
		'ready/form': {
			'value-input-changed':
				'ready/input-and-form | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input-and-form | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
			'value-input-changed/undefined': 'ready/form | ignored | {} | []',
			'default-value-input-changed': 'ready/form | ignored | {} | []',
			'disabled-input-changed':
				'ready/form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/form | ignored | {} | []',
			'governor-disabled-changed':
				'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form/form-written | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form/reporting/equal | accepted | {"pending":{"kind":"reporting","id":1,"value":false,"reported":{"kind":"equal"},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[]},"proposals":1} | [{"type":"report-change","id":1,"listener":"onChange","value":false}]',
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
				'ready/form | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
		'ready/announcing': {
			'value-input-changed':
				'ready/input/announcing | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/announcing | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/announcing | ignored | {} | []',
			'default-value-input-changed': 'ready/announcing | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/announcing | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/announcing | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/governing | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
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
				'ready/announcing | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
		'ready/queued': {
			'value-input-changed':
				'ready/input/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/queued | ignored | {} | []',
			'default-value-input-changed': 'ready/queued | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/queued | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/queued | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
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
				'ready/queued | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/governing | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/governing | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/governing | ignored | {} | []',
			'default-value-input-changed': 'ready/governing | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/governing | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/governing | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/governing | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/governing/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/governing/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/governing/queued | ignored | {} | []',
			'default-value-input-changed': 'ready/governing/queued | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/governing/queued | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/governing/queued | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/governing/queued | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input-and-form/governing | accepted | {"value":true,"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input-and-form/governing | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null}} | []',
			'value-input-changed/undefined': 'ready/form/governing | ignored | {} | []',
			'default-value-input-changed': 'ready/form/governing | ignored | {} | []',
			'disabled-input-changed':
				'ready/form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/form/governing | ignored | {} | []',
			'governor-disabled-changed':
				'ready/form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form/form-written/governing | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form/governing | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/announcing/asked | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/announcing/asked | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/announcing/asked | ignored | {} | []',
			'default-value-input-changed': 'ready/announcing/asked | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/announcing/asked | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/announcing/asked | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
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
				'ready/announcing/asked | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/governing/asked | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/governing/asked | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/governing/asked | ignored | {} | []',
			'default-value-input-changed': 'ready/governing/asked | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/governing/asked | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/governing/asked | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/governing/asked | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
		'configuring/awaiting-render': {
			'value-input-changed':
				'configuring/input/awaiting-render | accepted | {"value":true,"initialValue":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'configuring/input/awaiting-render | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'configuring/awaiting-render | ignored | {} | []',
			'default-value-input-changed':
				'configuring/awaiting-render | accepted | {"value":true,"initialValue":true} | [{"type":"relay-value","value":true,"source":"written"}]',
			'disabled-input-changed':
				'configuring/awaiting-render | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'configuring/awaiting-render | ignored | {} | []',
			'governor-disabled-changed':
				'configuring/awaiting-render | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'configuring/awaiting-render | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
			'field-render-passed': 'configuring | accepted | {"fieldReport":{"kind":"none"}} | []',
			'field-render-passed/start': 'configuring | accepted | {"fieldReport":{"kind":"none"}} | []',
			'owner-render-passed': 'configuring/awaiting-render | ignored | {} | []',
			'owner-render-passed/stale': 'configuring/awaiting-render | ignored | {} | []',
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
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/awaiting-render | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
			'field-render-passed': 'ready | accepted | {"fieldReport":{"kind":"none"}} | []',
			'field-render-passed/start': 'ready | accepted | {"fieldReport":{"kind":"none"}} | []',
			'owner-render-passed': 'ready/awaiting-render | ignored | {} | []',
			'owner-render-passed/stale': 'ready/awaiting-render | ignored | {} | []',
			destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
		},
		'ready/form/reporting': {
			'value-input-changed':
				'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"value","value":true},"queued":[]}} | []',
			'value-input-changed/same':
				'ready/input-and-form/reporting/held | accepted | {"owner":{"kind":"input-and-form","listener":"onChange","touchListener":null},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"value","value":false},"queued":[]}} | []',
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
				'ready/form/form-written/reporting/held | accepted | {"formWrite":{"kind":"seen"},"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"value","value":true},"queued":[]}} | [{"type":"relay-form-written","value":true}]',
			'form-disabled-changed': 'ready/form/reporting/disabled-since | accepted | {"disabledByForm":true} | []',
			'form-disabled-changed/off': 'ready/form/reporting | ignored | {} | []',
			'form-change-registered': 'ready/form/reporting | accepted | {} | []',
			'form-touch-registered':
				'ready/form/reporting | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":"onTouched"}} | []',
			'change-proposed':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-announced':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-proposed/item-press':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"item-press","cause":"click","settle":null}]}} | []',
			'change-proposed/clear-press':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"clear-press","cause":"click","settle":null}]}} | []',
			'change-proposed/escape-key':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"escape-key","cause":"key","settle":null}]}} | []',
			'change-proposed/chip-remove-press':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"chip-remove-press","cause":"click","settle":null}]}} | []',
			'change-proposed/asked':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click"}]}} | []',
			'change-proposed/same/asked':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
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
				'ready/form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
			'change-reported/failed':
				'ready/form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
			'change-reported/stale': 'ready/form/reporting | ignored | {} | []',
			'queue-resumed': 'ready/form/reporting | ignored | {} | []',
			'waiting-change-due': 'ready/form/reporting | ignored | {} | []',
			'held-write-released': 'ready/form/reporting | ignored | {} | []',
			'program-value-set':
				'ready/form/reporting/held | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"value","value":true},"queued":[]}} | []',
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
		'ready/resuming': {
			'value-input-changed':
				'ready/input/resuming | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/resuming | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/resuming | ignored | {} | []',
			'default-value-input-changed': 'ready/resuming | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/resuming | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/resuming | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/resuming | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/resuming | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/resuming | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | []',
			'value-input-changed/undefined': 'ready/resuming/held | ignored | {} | []',
			'default-value-input-changed': 'ready/resuming/held | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/resuming/held | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/resuming | accepted | {"value":true,"formWrite":{"kind":"seen"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/resuming | accepted | {"value":true,"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'program-value-set':
				'ready/resuming | accepted | {"value":true,"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input-and-form/resuming | accepted | {"value":true,"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input-and-form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | []',
			'value-input-changed/undefined':
				'ready/form/resuming/held | accepted | {"owner":{"kind":"form","listener":"onChange","touchListener":null}} | []',
			'default-value-input-changed': 'ready/input-and-form/resuming/held | ignored | {} | []',
			'disabled-input-changed':
				'ready/input-and-form/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/input-and-form/resuming/held | ignored | {} | []',
			'governor-disabled-changed':
				'ready/input-and-form/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/input-and-form/form-written/resuming | accepted | {"value":true,"formWrite":{"kind":"seen"},"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/input-and-form/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/input-and-form/resuming | accepted | {"value":true,"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'program-value-set':
				'ready/input-and-form/resuming | accepted | {"value":true,"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/resuming/untold | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/form-written/resuming/untold | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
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
			'change-proposed/asked':
				'ready/resuming/untold | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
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
				'ready/resuming/untold-readonly | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"only","told":{"disabled":true,"readonly":false,"own":true,"role":"governed"}},"queued":[]}} | [{"type":"resume-queue"},{"type":"relay-disabled","disabled":true}]',
			'waiting-change-due': 'ready/resuming/untold | ignored | {} | []',
			'held-write-released': 'ready/resuming/untold | ignored | {} | []',
			'program-value-set':
				'ready/resuming/untold | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/resuming/queued | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/resuming/queued | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/resuming/queued | ignored | {} | []',
			'default-value-input-changed': 'ready/resuming/queued | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/resuming/queued | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/resuming/queued | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/resuming/queued | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/resuming/answering | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/resuming/answering | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/resuming/answering | ignored | {} | []',
			'default-value-input-changed': 'ready/resuming/answering | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/resuming/answering | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/resuming/answering | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/resuming/answering | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/resuming/answering-same | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
			'value-input-changed/same':
				'ready/input/resuming/answering-same | accepted | {"owner":{"kind":"input","answer":{"kind":"settled"}}} | []',
			'value-input-changed/undefined': 'ready/resuming/answering-same | ignored | {} | []',
			'default-value-input-changed': 'ready/resuming/answering-same | ignored | {} | []',
			'disabled-input-changed':
				'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"relay-disabled","disabled":true}]',
			'disabled-input-changed/off': 'ready/resuming/answering-same | ignored | {} | []',
			'governor-disabled-changed':
				'ready/disabled/governor | accepted | {"disabledByGovernor":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/form-written/resuming/answering-same | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
			'form-disabled-changed':
				'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"relay-disabled","disabled":true}]',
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
				'ready/resuming/answering-same | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/input/resuming/untold-readonly | accepted | {"value":true,"owner":{"kind":"input","answer":{"kind":"settled"}}} | [{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/form-written/resuming/untold-readonly | accepted | {"value":true,"formWrite":{"kind":"seen"}} | [{"type":"relay-form-written","value":true},{"type":"relay-value","value":true,"source":"written"}]',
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
				'ready/resuming/untold-readonly | accepted | {"value":true} | [{"type":"relay-value","value":true,"source":"written"}]',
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
	},
	'governed/pressed': {
		configuring: {
			'change-proposed': 'configuring | ignored | {} | []',
			'change-proposed/same': 'configuring | ignored | {} | []',
			'change-proposed/item-press': 'configuring | ignored | {} | []',
			'change-proposed/clear-press': 'configuring | ignored | {} | []',
			'change-proposed/escape-key': 'configuring | ignored | {} | []',
			'change-proposed/chip-remove-press': 'configuring | ignored | {} | []',
			'change-proposed/asked': 'configuring | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'configuring | ignored | {} | []',
			'change-announced': 'configuring | ignored | {} | []',
			'change-governed': 'configuring | ignored | {} | []',
			'change-governed/vetoed': 'configuring | ignored | {} | []',
		},
		ready: {
			'change-proposed': 'ready | ignored | {} | []',
			'change-proposed/same':
				'ready/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
			'change-proposed/item-press': 'ready | ignored | {} | []',
			'change-proposed/clear-press': 'ready | ignored | {} | []',
			'change-proposed/escape-key': 'ready | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready | ignored | {} | []',
			'change-proposed/asked': 'ready | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
			'change-canceled': 'ready | ignored | {} | []',
			'change-announced': 'ready | ignored | {} | []',
			'change-governed': 'ready | ignored | {} | []',
			'change-governed/vetoed': 'ready | ignored | {} | []',
		},
		'ready/form': {
			'change-proposed': 'ready/form | ignored | {} | []',
			'change-proposed/same':
				'ready/form/announcing | accepted | {"pending":{"kind":"announcing","id":1,"value":false,"reason":"none","cause":"program","settle":null,"queued":[]},"proposals":1} | [{"type":"announce-change","id":1,"value":false,"reason":"none","cause":"program"}]',
			'change-proposed/item-press': 'ready/form | ignored | {} | []',
			'change-proposed/clear-press': 'ready/form | ignored | {} | []',
			'change-proposed/escape-key': 'ready/form | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/form | ignored | {} | []',
			'change-proposed/asked': 'ready/form | ignored | {} | [{"type":"settle-proposal","outcome":"equal"}]',
			'change-canceled': 'ready/form | ignored | {} | []',
			'change-announced': 'ready/form | ignored | {} | []',
			'change-governed': 'ready/form | ignored | {} | []',
			'change-governed/vetoed': 'ready/form | ignored | {} | []',
		},
		'ready/announcing': {
			'change-proposed':
				'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled': 'ready | accepted | {"pending":{"kind":"none"}} | []',
			'change-announced':
				'ready/governing | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/announcing | ignored | {} | []',
			'change-governed/vetoed': 'ready/announcing | ignored | {} | []',
		},
		'ready/queued': {
			'change-proposed':
				'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/queued | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"resume-queue"}]',
			'change-announced':
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/queued | ignored | {} | []',
			'change-governed/vetoed': 'ready/queued | ignored | {} | []',
		},
		'ready/governing': {
			'change-proposed':
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled': 'ready/governing | ignored | {} | []',
			'change-announced': 'ready/governing | ignored | {} | []',
			'change-governed': 'ready | accepted | {"pending":{"kind":"none"}} | [{"type":"emit-change","value":true}]',
			'change-governed/vetoed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		},
		'ready/governing/queued': {
			'change-proposed':
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled': 'ready/governing/queued | ignored | {} | []',
			'change-announced': 'ready/governing/queued | ignored | {} | []',
			'change-governed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true}]',
			'change-governed/vetoed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		},
		'ready/form/governing': {
			'change-proposed':
				'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/form/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled': 'ready/form/governing | ignored | {} | []',
			'change-announced': 'ready/form/governing | ignored | {} | []',
			'change-governed':
				'ready/form/reporting | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"settle":null,"reported":{"kind":"change","changes":false,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[]}} | [{"type":"report-change","id":1,"listener":"onChange","value":true}]',
			'change-governed/vetoed': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		},
		'ready/announcing/asked': {
			'change-proposed':
				'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/announcing/asked | accepted | {"pending":{"kind":"announcing","id":1,"value":true,"reason":"input-paste","cause":"first","queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
			'change-announced':
				'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/announcing/asked | ignored | {} | []',
			'change-governed/vetoed': 'ready/announcing/asked | ignored | {} | []',
		},
		'ready/governing/asked': {
			'change-proposed':
				'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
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
			'change-canceled': 'ready/governing/asked | ignored | {} | []',
			'change-announced': 'ready/governing/asked | ignored | {} | []',
			'change-governed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"}]',
			'change-governed/vetoed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		},
		'ready/form/reporting': {
			'change-proposed':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/form/reporting/queued | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"reported":{"kind":"change","changes":true,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/form/reporting | ignored | {} | []',
			'change-governed/vetoed': 'ready/form/reporting | ignored | {} | []',
			'change-reported':
				'ready/form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"},{"type":"relay-value","value":true,"source":"proposed"}]',
			'change-reported/failed':
				'ready/form/resuming | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"failed"},{"type":"relay-value","value":true,"source":"proposed"}]',
			'owner-render-passed': 'ready/form/reporting | ignored | {} | []',
		},
		'ready/resuming': {
			'change-proposed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/resuming | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming | ignored | {} | []',
			'change-reported': 'ready/resuming | ignored | {} | []',
			'change-reported/failed': 'ready/resuming | ignored | {} | []',
			'owner-render-passed': 'ready/resuming | ignored | {} | []',
		},
		'ready/resuming/held': {
			'change-proposed':
				'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/resuming/held | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming/held | ignored | {} | []',
			'change-reported': 'ready/resuming/held | ignored | {} | []',
			'change-reported/failed': 'ready/resuming/held | ignored | {} | []',
			'owner-render-passed': 'ready/resuming/held | ignored | {} | []',
		},
		'ready/input-and-form/resuming/held': {
			'change-proposed':
				'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/input-and-form/resuming/held | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"value","value":true},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/input-and-form/resuming/held | ignored | {} | []',
			'change-governed/vetoed': 'ready/input-and-form/resuming/held | ignored | {} | []',
			'change-reported': 'ready/input-and-form/resuming/held | ignored | {} | []',
			'change-reported/failed': 'ready/input-and-form/resuming/held | ignored | {} | []',
			'owner-render-passed': 'ready/input-and-form/resuming/held | ignored | {} | []',
		},
		'ready/resuming/untold': {
			'change-proposed': 'ready/resuming/untold | ignored | {} | []',
			'change-proposed/same': 'ready/resuming/untold | ignored | {} | []',
			'change-proposed/same-reported':
				'ready/resuming/untold | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-governed': 'ready/resuming/untold | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming/untold | ignored | {} | []',
			'change-reported': 'ready/resuming/untold | ignored | {} | []',
			'change-reported/failed': 'ready/resuming/untold | ignored | {} | []',
			'owner-render-passed': 'ready/resuming/untold | ignored | {} | []',
		},
		'ready/resuming/queued': {
			'change-proposed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/resuming/queued | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming/queued | ignored | {} | []',
			'change-reported': 'ready/resuming/queued | ignored | {} | []',
			'change-reported/failed': 'ready/resuming/queued | ignored | {} | []',
			'owner-render-passed': 'ready/resuming/queued | ignored | {} | []',
		},
		'ready/resuming/answering': {
			'change-proposed':
				'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/resuming/answering | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"},{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/resuming/answering | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming/answering | ignored | {} | []',
			'change-reported': 'ready/resuming/answering | ignored | {} | []',
			'change-reported/failed': 'ready/resuming/answering | ignored | {} | []',
			'owner-render-passed': 'ready/resuming/answering | ignored | {} | []',
		},
		'ready/resuming/answering-same': {
			'change-proposed':
				'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":true,"reason":"input-change","cause":"click","settle":null}]}} | []',
			'change-proposed/same':
				'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program","settle":null}]}} | []',
			'change-proposed/same-reported':
				'ready/resuming/answering-same | accepted | {"pending":{"kind":"resuming","turn":"answering","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"input-clear","cause":"third"},{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"none","cause":"program"}]}} | []',
			'change-governed': 'ready/resuming/answering-same | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming/answering-same | ignored | {} | []',
			'change-reported': 'ready/resuming/answering-same | ignored | {} | []',
			'change-reported/failed': 'ready/resuming/answering-same | ignored | {} | []',
			'owner-render-passed': 'ready/resuming/answering-same | ignored | {} | []',
		},
		'ready/resuming/untold-readonly': {
			'change-proposed': 'ready/resuming/untold-readonly | ignored | {} | []',
			'change-proposed/same': 'ready/resuming/untold-readonly | ignored | {} | []',
			'change-proposed/same-reported':
				'ready/resuming/untold-readonly | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-governed': 'ready/resuming/untold-readonly | ignored | {} | []',
			'change-governed/vetoed': 'ready/resuming/untold-readonly | ignored | {} | []',
			'change-reported': 'ready/resuming/untold-readonly | ignored | {} | []',
			'change-reported/failed': 'ready/resuming/untold-readonly | ignored | {} | []',
			'owner-render-passed': 'ready/resuming/untold-readonly | ignored | {} | []',
		},
	},
	'governed/disabled': {
		configuring: {
			'change-proposed': 'configuring | ignored | {} | []',
			'change-proposed/same': 'configuring | ignored | {} | []',
			'change-proposed/item-press': 'configuring | ignored | {} | []',
			'change-proposed/clear-press': 'configuring | ignored | {} | []',
			'change-proposed/escape-key': 'configuring | ignored | {} | []',
			'change-proposed/chip-remove-press': 'configuring | ignored | {} | []',
			'change-proposed/asked': 'configuring | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'configuring | ignored | {} | []',
			'change-announced': 'configuring | ignored | {} | []',
			'change-governed': 'configuring | ignored | {} | []',
			'change-governed/vetoed': 'configuring | ignored | {} | []',
		},
		ready: {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/disabled/governor | ignored | {} | []',
			'change-announced': 'ready/disabled/governor | ignored | {} | []',
			'change-governed': 'ready/disabled/governor | ignored | {} | []',
			'change-governed/vetoed': 'ready/disabled/governor | ignored | {} | []',
		},
		'ready/form': {
			'change-proposed': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/form/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/form/disabled/governor | ignored | {} | []',
			'change-announced': 'ready/form/disabled/governor | ignored | {} | []',
			'change-governed': 'ready/form/disabled/governor | ignored | {} | []',
			'change-governed/vetoed': 'ready/form/disabled/governor | ignored | {} | []',
		},
		'ready/announcing': {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/disabled/governor | accepted | {"pending":{"kind":"none"}} | []',
			'change-announced':
				'ready/disabled/governor | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/disabled/governor | ignored | {} | []',
			'change-governed/vetoed': 'ready/disabled/governor | ignored | {} | []',
		},
		'ready/queued': {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled':
				'ready/disabled/governor | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"resume-queue"}]',
			'change-announced':
				'ready/disabled/governor | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/disabled/governor | ignored | {} | []',
			'change-governed/vetoed': 'ready/disabled/governor | ignored | {} | []',
		},
		'ready/governing': {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/disabled/governor | ignored | {} | []',
			'change-announced': 'ready/disabled/governor | ignored | {} | []',
			'change-governed':
				'ready/disabled/governor | accepted | {"pending":{"kind":"none"}} | [{"type":"emit-change","value":true}]',
			'change-governed/vetoed': 'ready/disabled/governor | accepted | {"pending":{"kind":"none"}} | []',
		},
		'ready/governing/queued': {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/disabled/governor | ignored | {} | []',
			'change-announced': 'ready/disabled/governor | ignored | {} | []',
			'change-governed':
				'ready/disabled/governor | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true}]',
			'change-governed/vetoed':
				'ready/disabled/governor | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		},
		'ready/form/governing': {
			'change-proposed': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/form/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/form/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/form/disabled/governor | ignored | {} | []',
			'change-announced': 'ready/form/disabled/governor | ignored | {} | []',
			'change-governed':
				'ready/form/disabled/governor | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"settle":null,"reported":{"kind":"change","changes":false,"touches":false},"told":{"disabled":true,"readonly":false,"own":true,"role":"governed"},"held":{"kind":"none"},"queued":[]}} | [{"type":"report-change","id":1,"listener":"onChange","value":true}]',
			'change-governed/vetoed': 'ready/form/disabled/governor | accepted | {"pending":{"kind":"none"}} | []',
		},
		'ready/announcing/asked': {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled':
				'ready/disabled/governor | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
			'change-announced':
				'ready/disabled/governor | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/disabled/governor | ignored | {} | []',
			'change-governed/vetoed': 'ready/disabled/governor | ignored | {} | []',
		},
		'ready/governing/asked': {
			'change-proposed': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/same': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/item-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/clear-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/escape-key': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/disabled/governor | ignored | {} | []',
			'change-proposed/asked':
				'ready/disabled/governor | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/disabled/governor | ignored | {} | []',
			'change-announced': 'ready/disabled/governor | ignored | {} | []',
			'change-governed':
				'ready/disabled/governor | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"}]',
			'change-governed/vetoed':
				'ready/disabled/governor | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		},
	},
	'governed/locked': {
		configuring: {
			'change-proposed': 'configuring | ignored | {} | []',
			'change-proposed/same': 'configuring | ignored | {} | []',
			'change-proposed/item-press': 'configuring | ignored | {} | []',
			'change-proposed/clear-press': 'configuring | ignored | {} | []',
			'change-proposed/escape-key': 'configuring | ignored | {} | []',
			'change-proposed/chip-remove-press': 'configuring | ignored | {} | []',
			'change-proposed/asked': 'configuring | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'configuring | ignored | {} | []',
			'change-announced': 'configuring | ignored | {} | []',
			'change-governed': 'configuring | ignored | {} | []',
			'change-governed/vetoed': 'configuring | ignored | {} | []',
		},
		ready: {
			'change-proposed': 'ready | ignored | {} | []',
			'change-proposed/same': 'ready | ignored | {} | []',
			'change-proposed/item-press': 'ready | ignored | {} | []',
			'change-proposed/clear-press': 'ready | ignored | {} | []',
			'change-proposed/escape-key': 'ready | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready | ignored | {} | []',
			'change-proposed/asked': 'ready | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready | ignored | {} | []',
			'change-announced': 'ready | ignored | {} | []',
			'change-governed': 'ready | ignored | {} | []',
			'change-governed/vetoed': 'ready | ignored | {} | []',
		},
		'ready/form': {
			'change-proposed': 'ready/form | ignored | {} | []',
			'change-proposed/same': 'ready/form | ignored | {} | []',
			'change-proposed/item-press': 'ready/form | ignored | {} | []',
			'change-proposed/clear-press': 'ready/form | ignored | {} | []',
			'change-proposed/escape-key': 'ready/form | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/form | ignored | {} | []',
			'change-proposed/asked': 'ready/form | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/form | ignored | {} | []',
			'change-announced': 'ready/form | ignored | {} | []',
			'change-governed': 'ready/form | ignored | {} | []',
			'change-governed/vetoed': 'ready/form | ignored | {} | []',
		},
		'ready/announcing': {
			'change-proposed': 'ready/announcing | ignored | {} | []',
			'change-proposed/same': 'ready/announcing | ignored | {} | []',
			'change-proposed/item-press': 'ready/announcing | ignored | {} | []',
			'change-proposed/clear-press': 'ready/announcing | ignored | {} | []',
			'change-proposed/escape-key': 'ready/announcing | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/announcing | ignored | {} | []',
			'change-proposed/asked': 'ready/announcing | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready | accepted | {"pending":{"kind":"none"}} | []',
			'change-announced':
				'ready/governing | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/announcing | ignored | {} | []',
			'change-governed/vetoed': 'ready/announcing | ignored | {} | []',
		},
		'ready/queued': {
			'change-proposed': 'ready/queued | ignored | {} | []',
			'change-proposed/same': 'ready/queued | ignored | {} | []',
			'change-proposed/item-press': 'ready/queued | ignored | {} | []',
			'change-proposed/clear-press': 'ready/queued | ignored | {} | []',
			'change-proposed/escape-key': 'ready/queued | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/queued | ignored | {} | []',
			'change-proposed/asked': 'ready/queued | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"resume-queue"}]',
			'change-announced':
				'ready/governing/queued | accepted | {"pending":{"kind":"governing","id":1,"value":true,"settle":null,"queued":[{"value":true,"reason":"keyboard","cause":"second","settle":null},{"value":false,"reason":"input-clear","cause":"third","settle":null}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/queued | ignored | {} | []',
			'change-governed/vetoed': 'ready/queued | ignored | {} | []',
		},
		'ready/governing': {
			'change-proposed': 'ready/governing | ignored | {} | []',
			'change-proposed/same': 'ready/governing | ignored | {} | []',
			'change-proposed/item-press': 'ready/governing | ignored | {} | []',
			'change-proposed/clear-press': 'ready/governing | ignored | {} | []',
			'change-proposed/escape-key': 'ready/governing | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/governing | ignored | {} | []',
			'change-proposed/asked': 'ready/governing | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/governing | ignored | {} | []',
			'change-announced': 'ready/governing | ignored | {} | []',
			'change-governed': 'ready | accepted | {"pending":{"kind":"none"}} | [{"type":"emit-change","value":true}]',
			'change-governed/vetoed': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		},
		'ready/governing/queued': {
			'change-proposed': 'ready/governing/queued | ignored | {} | []',
			'change-proposed/same': 'ready/governing/queued | ignored | {} | []',
			'change-proposed/item-press': 'ready/governing/queued | ignored | {} | []',
			'change-proposed/clear-press': 'ready/governing/queued | ignored | {} | []',
			'change-proposed/escape-key': 'ready/governing/queued | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/governing/queued | ignored | {} | []',
			'change-proposed/asked':
				'ready/governing/queued | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/governing/queued | ignored | {} | []',
			'change-announced': 'ready/governing/queued | ignored | {} | []',
			'change-governed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true}]',
			'change-governed/vetoed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":false,"reason":"keyboard","cause":"second","settle":null}]}} | [{"type":"resume-queue"}]',
		},
		'ready/form/governing': {
			'change-proposed': 'ready/form/governing | ignored | {} | []',
			'change-proposed/same': 'ready/form/governing | ignored | {} | []',
			'change-proposed/item-press': 'ready/form/governing | ignored | {} | []',
			'change-proposed/clear-press': 'ready/form/governing | ignored | {} | []',
			'change-proposed/escape-key': 'ready/form/governing | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/form/governing | ignored | {} | []',
			'change-proposed/asked': 'ready/form/governing | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/form/governing | ignored | {} | []',
			'change-announced': 'ready/form/governing | ignored | {} | []',
			'change-governed':
				'ready/form/reporting | accepted | {"pending":{"kind":"reporting","id":1,"value":true,"settle":null,"reported":{"kind":"change","changes":false,"touches":false},"told":{"disabled":false,"readonly":false,"own":false,"role":"governed"},"held":{"kind":"none"},"queued":[]}} | [{"type":"report-change","id":1,"listener":"onChange","value":true}]',
			'change-governed/vetoed': 'ready/form | accepted | {"pending":{"kind":"none"}} | []',
		},
		'ready/announcing/asked': {
			'change-proposed': 'ready/announcing/asked | ignored | {} | []',
			'change-proposed/same': 'ready/announcing/asked | ignored | {} | []',
			'change-proposed/item-press': 'ready/announcing/asked | ignored | {} | []',
			'change-proposed/clear-press': 'ready/announcing/asked | ignored | {} | []',
			'change-proposed/escape-key': 'ready/announcing/asked | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/announcing/asked | ignored | {} | []',
			'change-proposed/asked':
				'ready/announcing/asked | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
			'change-announced':
				'ready/governing/asked | accepted | {"pending":{"kind":"governing","id":1,"value":true,"queued":[{"value":true,"reason":"keyboard","cause":"second"},{"value":false,"reason":"input-clear","cause":"third"}]}} | [{"type":"govern-change","id":1,"value":true,"reason":"input-paste","cause":"first"}]',
			'change-governed': 'ready/announcing/asked | ignored | {} | []',
			'change-governed/vetoed': 'ready/announcing/asked | ignored | {} | []',
		},
		'ready/governing/asked': {
			'change-proposed': 'ready/governing/asked | ignored | {} | []',
			'change-proposed/same': 'ready/governing/asked | ignored | {} | []',
			'change-proposed/item-press': 'ready/governing/asked | ignored | {} | []',
			'change-proposed/clear-press': 'ready/governing/asked | ignored | {} | []',
			'change-proposed/escape-key': 'ready/governing/asked | ignored | {} | []',
			'change-proposed/chip-remove-press': 'ready/governing/asked | ignored | {} | []',
			'change-proposed/asked':
				'ready/governing/asked | ignored | {} | [{"type":"settle-proposal","outcome":"refused"}]',
			'change-canceled': 'ready/governing/asked | ignored | {} | []',
			'change-announced': 'ready/governing/asked | ignored | {} | []',
			'change-governed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"emit-change","value":true},{"type":"settle-proposal","outcome":"emitted"}]',
			'change-governed/vetoed':
				'ready/resuming/queued | accepted | {"pending":{"kind":"resuming","turn":"next","held":{"kind":"none"},"heard":{"kind":"everything"},"queued":[{"value":true,"reason":"keyboard","cause":"second"}]}} | [{"type":"resume-queue"},{"type":"settle-proposal","outcome":"refused"}]',
		},
	},
};

function proposedOn(state: TestState, value: boolean, under: BrnFormControlContext<boolean>) {
	return nextBrnFormControlState(
		state,
		{ type: 'change-proposed', value, reason: 'input-change', cause: 'click', settle: null },
		under,
	);
}

describe('a governed control', () => {
	for (const name of Object.keys(table) as ContextName[]) {
		describe(name, () => {
			for (const [row, outcomes] of Object.entries(table[name]) as [Row, Partial<Record<ColumnName, string>>][]) {
				describe(row, () => {
					for (const [column, outcome] of Object.entries(outcomes) as [ColumnName, string][]) {
						test(column, () => {
							expect(outcomeOf(row, column, contexts[name], startOf(name, row))).toBe(outcome);
						});
					}
				});
			}
		});
	}

	test('under a governor every event has an outcome for every pending kind', () => {
		expect(Object.keys(table.governed)).toEqual([
			'configuring',
			'ready',
			'ready/form',
			'ready/announcing',
			'ready/queued',
			'ready/governing',
			'ready/governing/queued',
			'ready/form/governing',
			'ready/announcing/asked',
			'ready/governing/asked',
			'configuring/awaiting-render',
			'ready/awaiting-render',
			'ready/form/reporting',
			'ready/resuming',
			'ready/resuming/held',
			'ready/input-and-form/resuming/held',
			'ready/resuming/untold',
			'ready/resuming/queued',
			'ready/resuming/answering',
			'ready/resuming/answering-same',
			'ready/resuming/untold-readonly',
		]);
		for (const outcomes of Object.values(table.governed)) expect(Object.keys(outcomes)).toEqual(Object.keys(columns));
	});

	test('a change is asked of its own listeners, then of the governor, and announced as changed only when taken', () => {
		const proposed = proposedOn(ready, true, governed(false));
		expect(proposed.commands).toEqual([
			{ type: 'announce-change', id: 1, value: true, reason: 'input-change', cause: 'click' },
		]);
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(announced.state).toMatchObject({ value: false, pending: { kind: 'governing', id: 1, value: true } });
		expect(announced.commands).toEqual([
			{ type: 'govern-change', id: 1, value: true, reason: 'input-change', cause: 'click' },
		]);
		const taken = nextBrnFormControlState(
			announced.state,
			{ type: 'change-governed', id: 1, outcome: 'emitted' },
			governed(true),
		);
		expect(taken.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		expect(taken.commands).toEqual([{ type: 'emit-change', value: true }]);
	});

	test('a change the governor vetoes is not announced as changed', () => {
		const proposed = proposedOn(ready, true, governed(false));
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
		const vetoed = nextBrnFormControlState(
			announced.state,
			{ type: 'change-governed', id: 1, outcome: 'refused' },
			governed(false),
		);
		expect(vetoed.state).toMatchObject({ pending: { kind: 'none' } });
		expect(vetoed.commands).toEqual([]);
	});

	test('a canceled change never reaches the governor', () => {
		const proposed = proposedOn(ready, true, governed(false));
		const canceled = nextBrnFormControlState(proposed.state, { type: 'change-canceled', id: 1 }, governed(false));
		expect(canceled.commands).toEqual([]);
		const announced = nextBrnFormControlState(canceled.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(announced.commands).toEqual([]);
		expect(announced.result.decision).toBe('ignored');
	});

	test('a proposal queued while the governor decides is read against the value the governor ends with', () => {
		const first = proposedOn(ready, true, governed(false));
		const queued = proposedOn(first.state, true, governed(false));
		const announced = nextBrnFormControlState(queued.state, { type: 'change-announced', id: 1 }, governed(false));
		const taken = reportedAfter(
			announced.state,
			{ type: 'change-governed', id: 1, outcome: 'emitted' },
			governed(true),
		);
		expect(taken.state).toMatchObject({ pending: { kind: 'none' } });
		const vetoed = reportedAfter(
			announced.state,
			{ type: 'change-governed', id: 1, outcome: 'refused' },
			governed(false),
		);
		expect(vetoed.commands).toEqual([
			{ type: 'announce-change', id: 2, value: true, reason: 'input-change', cause: 'click' },
		]);
	});

	test('a governed control with a form of its own tells that form what the governor took', () => {
		const bound: TestState = { ...ready, owner: { kind: 'form', listener: 'onChange', touchListener: null } };
		const proposed = proposedOn(bound, true, governed(false));
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
		const taken = reportedAfter(
			announced.state,
			{ type: 'change-governed', id: 1, outcome: 'emitted' },
			governed(true),
		);
		expect(taken.commands).toEqual([
			{ type: 'report-change', id: 1, listener: 'onChange', value: true },
			{ type: 'emit-change', value: true },
		]);
	});

	describe('a proposal that asked to be told', () => {
		const settle = (): void => undefined;
		const asked = { type: 'change-proposed', value: true, reason: 'input-change', cause: 'click', settle } as const;

		test('hears yes when its change passes, after the change was emitted', () => {
			const proposed = nextBrnFormControlState(ready, asked, context);
			const passed = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, context);
			expect(passed.commands).toEqual([
				{ type: 'await-field-render' },
				{ type: 'emit-change', value: true },
				{ type: 'settle-proposal', settle, outcome: 'emitted' },
				{ type: 'relay-value', value: true, source: 'proposed' },
			]);
		});

		test('hears no when a listener cancels, when it is refused, and when it is dropped from the queue', () => {
			const proposed = nextBrnFormControlState(ready, asked, context);
			const canceled = nextBrnFormControlState(proposed.state, { type: 'change-canceled', id: 1 }, context);
			expect(canceled.commands).toEqual([{ type: 'settle-proposal', settle, outcome: 'refused' }]);

			const refused = nextBrnFormControlState({ ...ready, disabledByInput: true }, asked, context);
			expect(refused.commands).toEqual([{ type: 'settle-proposal', settle, outcome: 'refused' }]);
			const same = nextBrnFormControlState({ ...ready, value: true }, asked, context);
			expect(same.commands).toEqual([{ type: 'settle-proposal', settle, outcome: 'equal' }]);

			const first = proposedOn(ready, true, context);
			const queued = nextBrnFormControlState(first.state, asked, context);
			const ended = reportedAfter(queued.state, { type: 'change-announced', id: 1 }, context);
			expect(ended.commands).toEqual([
				{ type: 'await-field-render' },
				{ type: 'emit-change', value: true },
				{ type: 'relay-value', value: true, source: 'proposed' },
				{ type: 'settle-proposal', settle, outcome: 'equal' },
			]);
		});

		test.each(['repeated', 'equal'] as const)(
			'hears that its governor found the change %s, without an emission',
			(outcome) => {
				const proposed = nextBrnFormControlState(ready, asked, governed(false));
				const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
				const step = nextBrnFormControlState(
					announced.state,
					{ type: 'change-governed', id: 1, outcome },
					governed(false),
				);
				expect(step.commands).toEqual([{ type: 'settle-proposal', settle, outcome }]);
				expect(step.state).toMatchObject({ pending: { kind: 'none' } });
			},
		);

		test('hears what the governor answered', () => {
			const proposed = nextBrnFormControlState(ready, asked, governed(false));
			const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
			const vetoed = nextBrnFormControlState(
				announced.state,
				{ type: 'change-governed', id: 1, outcome: 'refused' },
				governed(false),
			);
			expect(vetoed.commands).toEqual([{ type: 'settle-proposal', settle, outcome: 'refused' }]);
		});
	});

	test('the views read the governor', () => {
		const held = { kind: 'governed', value: true, locked: false } as const;
		expect(brnGovernedValue(false, { kind: 'own' })).toBe(false);
		expect(brnGovernedValue(false, held)).toBe(true);
		expect(brnGovernedDirty(true, { kind: 'own' })).toBe(true);
		expect(brnGovernedDirty(true, held)).toBe(false);
	});

	test('a control its governor disabled is disabled, loses its focus, and takes no proposal', () => {
		const disabled = nextBrnFormControlState(
			{ ...ready, focus: { kind: 'focused', visible: true } },
			{ type: 'governor-disabled-changed', disabled: true },
			governed(false),
		);
		expect(disabled.state).toMatchObject({ disabledByGovernor: true, focus: { kind: 'blurred' } });
		expect(brnFormControlDisabled(disabled.state)).toBe(true);
		expect(disabled.commands).toEqual([{ type: 'report-field-unfocused' }, { type: 'relay-disabled', disabled: true }]);
		const proposed = proposedOn(disabled.state, true, governed(false));
		expect(proposed.result.decision).toBe('ignored');
		const again = nextBrnFormControlState(
			disabled.state,
			{ type: 'governor-disabled-changed', disabled: true },
			governed(false),
		);
		expect(again.result.decision).toBe('ignored');
		expect(again.commands).toEqual([]);
	});

	test('knows whether a value was given from outside', () => {
		expect(brnFormControlValueGiven(ready, false, BRN_START_EMPTY)).toBe(false);
		expect(brnFormControlValueGiven({ ...ready, initialValue: true }, false, BRN_START_EMPTY)).toBe(true);
		expect(
			brnFormControlValueGiven(
				{ ...ready, owner: { kind: 'input', answer: { kind: 'settled' } } },
				false,
				BRN_START_EMPTY,
			),
		).toBe(true);
		expect(brnFormControlValueGiven({ kind: 'destroyed' }, false, BRN_START_EMPTY)).toBe(false);
	});
});
