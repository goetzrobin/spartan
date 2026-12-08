import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { nextBrnFormControlState } from './brn-form-control-steps';
import {
	CHANGE_LISTENER,
	type ColumnName,
	columns,
	context,
	outcomeOf,
	PENDING_ID,
	ready,
	type Row,
	rowOf,
	starts,
	type TestState,
} from './brn-form-control-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	configuring: {
		'value-input-changed': 'configuring | accepted | {"value":true,"initialValue":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'configuring | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'configuring | ignored | {} | []',
		'default-value-input-changed': 'configuring | accepted | {"value":true,"initialValue":true} | []',
		'disabled-input-changed': 'configuring | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'configuring | ignored | {} | []',
		'readonly-input-changed': 'configuring | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'configuring | ignored | {} | []',
		'id-input-changed': 'configuring | ignored | {} | []',
		initialised: 'ready | accepted | {"kind":"ready"} | []',
		rendered: 'configuring | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'configuring | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'configuring | ignored | {} | []',
		'form-value-written': 'configuring | accepted | {"value":true,"initialValue":true} | []',
		'form-disabled-changed': 'configuring | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'configuring | ignored | {} | []',
		'form-change-registered': 'configuring | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'configuring | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed': 'configuring | ignored | {} | []',
		'change-proposed/same': 'configuring | ignored | {} | []',
		'change-canceled': 'configuring | ignored | {} | []',
		'change-canceled/stale': 'configuring | ignored | {} | []',
		'change-announced': 'configuring | ignored | {} | []',
		'change-announced/stale': 'configuring | ignored | {} | []',
		'program-value-set': 'configuring | accepted | {"value":true,"initialValue":true} | []',
		focused: 'configuring | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'configuring | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'configuring | accepted | {"touched":true} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	ready: {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready | ignored | {} | []',
		'default-value-input-changed': 'ready | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready | ignored | {} | []',
		'readonly-input-changed': 'ready/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready | ignored | {} | []',
		'id-input-changed': 'ready | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready | ignored | {} | []',
		rendered: 'ready | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/labelled | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'ready | ignored | {} | []',
		'form-value-written': 'ready | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/disabled | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed':
			'ready/pending | accepted | {"pending":{"kind":"proposed","id":1,"value":true},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"cause":"click"}]',
		'change-proposed/same': 'ready | ignored | {} | []',
		'change-canceled': 'ready | ignored | {} | []',
		'change-canceled/stale': 'ready | ignored | {} | []',
		'change-announced': 'ready | ignored | {} | []',
		'change-announced/stale': 'ready | ignored | {} | []',
		'program-value-set': 'ready | accepted | {"value":true} | []',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready | accepted | {"touched":true} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/controlled': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true} | []',
		'value-input-changed/same': 'ready/controlled | ignored | {} | []',
		'value-input-changed/undefined': 'ready | accepted | {"mode":"uncontrolled"} | []',
		'default-value-input-changed': 'ready/controlled | ignored | {} | []',
		'disabled-input-changed': 'ready/controlled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/controlled | ignored | {} | []',
		'readonly-input-changed': 'ready/controlled | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/controlled | ignored | {} | []',
		'id-input-changed': 'ready/controlled | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/controlled | ignored | {} | []',
		rendered: 'ready/controlled | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/controlled | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'ready/controlled | ignored | {} | []',
		'form-value-written': 'ready/controlled | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/controlled | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/controlled | ignored | {} | []',
		'form-change-registered': 'ready/controlled | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready/controlled | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed':
			'ready/controlled | accepted | {"pending":{"kind":"proposed","id":1,"value":true},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"cause":"click"}]',
		'change-proposed/same': 'ready/controlled | ignored | {} | []',
		'change-canceled': 'ready/controlled | ignored | {} | []',
		'change-canceled/stale': 'ready/controlled | ignored | {} | []',
		'change-announced': 'ready/controlled | ignored | {} | []',
		'change-announced/stale': 'ready/controlled | ignored | {} | []',
		'program-value-set': 'ready/controlled | accepted | {"value":true} | []',
		focused: 'ready/controlled | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/controlled | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/controlled | accepted | {"touched":true} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/bound': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready/bound | ignored | {} | []',
		'default-value-input-changed': 'ready/bound | ignored | {} | []',
		'disabled-input-changed': 'ready/bound | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/bound | ignored | {} | []',
		'readonly-input-changed': 'ready/bound | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/bound | ignored | {} | []',
		'id-input-changed': 'ready/bound | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/bound | ignored | {} | []',
		rendered: 'ready/bound | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/bound | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'ready/bound | ignored | {} | []',
		'form-value-written': 'ready/bound | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/bound | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/bound | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {} | []',
		'form-touch-registered': 'ready/bound | accepted | {} | []',
		'change-proposed':
			'ready/bound | accepted | {"pending":{"kind":"proposed","id":1,"value":true},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"cause":"click"}]',
		'change-proposed/same': 'ready/bound | ignored | {} | []',
		'change-canceled': 'ready/bound | ignored | {} | []',
		'change-canceled/stale': 'ready/bound | ignored | {} | []',
		'change-announced': 'ready/bound | ignored | {} | []',
		'change-announced/stale': 'ready/bound | ignored | {} | []',
		'program-value-set': 'ready/bound | accepted | {"value":true} | []',
		focused: 'ready/bound | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/bound | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred:
			'ready/bound | accepted | {"touched":true} | [{"type":"report-touched","listener":"onTouched"},{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/disabled': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready/disabled | ignored | {} | []',
		'default-value-input-changed': 'ready/disabled | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled | ignored | {} | []',
		'disabled-input-changed/off': 'ready | accepted | {"disabledByInput":false} | []',
		'readonly-input-changed': 'ready/disabled | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/disabled | ignored | {} | []',
		'id-input-changed': 'ready/disabled | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/disabled | ignored | {} | []',
		rendered: 'ready/disabled | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/disabled | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":true}]',
		'label-resolved/none': 'ready/disabled | ignored | {} | []',
		'form-value-written': 'ready/disabled | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/disabled | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/disabled | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready/disabled | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed': 'ready/disabled | ignored | {} | []',
		'change-proposed/same': 'ready/disabled | ignored | {} | []',
		'change-canceled': 'ready/disabled | ignored | {} | []',
		'change-canceled/stale': 'ready/disabled | ignored | {} | []',
		'change-announced': 'ready/disabled | ignored | {} | []',
		'change-announced/stale': 'ready/disabled | ignored | {} | []',
		'program-value-set': 'ready/disabled | accepted | {"value":true} | []',
		focused: 'ready/disabled | ignored | {} | []',
		'focused/pointer': 'ready/disabled | ignored | {} | []',
		blurred: 'ready/disabled | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/readonly': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready/readonly | ignored | {} | []',
		'default-value-input-changed': 'ready/readonly | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/readonly | ignored | {} | []',
		'readonly-input-changed': 'ready/readonly | ignored | {} | []',
		'readonly-input-changed/off': 'ready | accepted | {"readonly":false} | []',
		'id-input-changed': 'ready/readonly | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/readonly | ignored | {} | []',
		rendered: 'ready/readonly | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/readonly | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'ready/readonly | ignored | {} | []',
		'form-value-written': 'ready/readonly | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/disabled | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/readonly | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready/readonly | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed': 'ready/readonly | ignored | {} | []',
		'change-proposed/same': 'ready/readonly | ignored | {} | []',
		'change-canceled': 'ready/readonly | ignored | {} | []',
		'change-canceled/stale': 'ready/readonly | ignored | {} | []',
		'change-announced': 'ready/readonly | ignored | {} | []',
		'change-announced/stale': 'ready/readonly | ignored | {} | []',
		'program-value-set': 'ready/readonly | accepted | {"value":true} | []',
		focused: 'ready/readonly | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/readonly | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/readonly | accepted | {"touched":true} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'ready/focused': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready/focused | ignored | {} | []',
		'default-value-input-changed': 'ready/focused | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled | accepted | {"disabledByInput":true,"focus":{"kind":"blurred"}} | []',
		'disabled-input-changed/off': 'ready/focused | ignored | {} | []',
		'readonly-input-changed': 'ready/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/focused | ignored | {} | []',
		'id-input-changed': 'ready/focused | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/focused | ignored | {} | []',
		rendered: 'ready/focused | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/focused | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'ready/focused | ignored | {} | []',
		'form-value-written': 'ready/focused | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/disabled | accepted | {"disabledByForm":true,"focus":{"kind":"blurred"}} | []',
		'form-disabled-changed/off': 'ready/focused | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready/focused | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed':
			'ready/focused | accepted | {"pending":{"kind":"proposed","id":1,"value":true},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"cause":"click"}]',
		'change-proposed/same': 'ready/focused | ignored | {} | []',
		'change-canceled': 'ready/focused | ignored | {} | []',
		'change-canceled/stale': 'ready/focused | ignored | {} | []',
		'change-announced': 'ready/focused | ignored | {} | []',
		'change-announced/stale': 'ready/focused | ignored | {} | []',
		'program-value-set': 'ready/focused | accepted | {"value":true} | []',
		focused: 'ready/focused | accepted | {} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready | accepted | {"touched":true,"focus":{"kind":"blurred"}} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed","focus":{"kind":"blurred"}} | []',
	},
	'ready/pending': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready/pending | ignored | {} | []',
		'default-value-input-changed': 'ready/pending | ignored | {} | []',
		'disabled-input-changed': 'ready/disabled | accepted | {"disabledByInput":true} | []',
		'disabled-input-changed/off': 'ready/pending | ignored | {} | []',
		'readonly-input-changed': 'ready/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/pending | ignored | {} | []',
		'id-input-changed': 'ready/pending | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/pending | ignored | {} | []',
		rendered: 'ready/pending | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/pending | accepted | {"labelId":"label-1"} | [{"type":"mark-label","disabled":false}]',
		'label-resolved/none': 'ready/pending | ignored | {} | []',
		'form-value-written': 'ready/pending | accepted | {"value":true} | []',
		'form-disabled-changed': 'ready/disabled | accepted | {"disabledByForm":true} | []',
		'form-disabled-changed/off': 'ready/pending | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready/pending | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed':
			'ready/pending | accepted | {"pending":{"kind":"proposed","id":2,"value":true},"proposals":2} | [{"type":"announce-change","id":2,"value":true,"cause":"click"}]',
		'change-proposed/same': 'ready/pending | ignored | {} | []',
		'change-canceled': 'ready | accepted | {"pending":{"kind":"none"}} | []',
		'change-canceled/stale': 'ready/pending | ignored | {} | []',
		'change-announced':
			'ready | accepted | {"value":true,"pending":{"kind":"none"}} | [{"type":"emit-change","value":true}]',
		'change-announced/stale': 'ready/pending | ignored | {} | []',
		'program-value-set': 'ready/pending | accepted | {"value":true} | []',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/pending | accepted | {"touched":true} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed","pending":{"kind":"none"}} | []',
	},
	'ready/labelled': {
		'value-input-changed': 'ready/controlled | accepted | {"value":true,"mode":"controlled"} | []',
		'value-input-changed/same': 'ready/controlled | accepted | {"mode":"controlled"} | []',
		'value-input-changed/undefined': 'ready/labelled | ignored | {} | []',
		'default-value-input-changed': 'ready/labelled | ignored | {} | []',
		'disabled-input-changed':
			'ready/disabled | accepted | {"disabledByInput":true} | [{"type":"mark-label","disabled":true}]',
		'disabled-input-changed/off': 'ready/labelled | ignored | {} | []',
		'readonly-input-changed': 'ready/readonly | accepted | {"readonly":true} | []',
		'readonly-input-changed/off': 'ready/labelled | ignored | {} | []',
		'id-input-changed': 'ready/labelled | accepted | {} | [{"type":"resolve-label"}]',
		initialised: 'ready/labelled | ignored | {} | []',
		rendered: 'ready/labelled | accepted | {} | [{"type":"resolve-label"}]',
		'label-resolved': 'ready/labelled | ignored | {} | []',
		'label-resolved/none': 'ready | accepted | {"labelId":null} | []',
		'form-value-written': 'ready/labelled | accepted | {"value":true} | []',
		'form-disabled-changed':
			'ready/disabled | accepted | {"disabledByForm":true} | [{"type":"mark-label","disabled":true}]',
		'form-disabled-changed/off': 'ready/labelled | ignored | {} | []',
		'form-change-registered': 'ready/bound | accepted | {"changeListener":"onChange"} | []',
		'form-touch-registered': 'ready/labelled | accepted | {"touchListener":"onTouched"} | []',
		'change-proposed':
			'ready/pending | accepted | {"pending":{"kind":"proposed","id":1,"value":true},"proposals":1} | [{"type":"announce-change","id":1,"value":true,"cause":"click"}]',
		'change-proposed/same': 'ready/labelled | ignored | {} | []',
		'change-canceled': 'ready/labelled | ignored | {} | []',
		'change-canceled/stale': 'ready/labelled | ignored | {} | []',
		'change-announced': 'ready/labelled | ignored | {} | []',
		'change-announced/stale': 'ready/labelled | ignored | {} | []',
		'program-value-set': 'ready/labelled | accepted | {"value":true} | []',
		focused: 'ready/focused | accepted | {"focus":{"kind":"focused","visible":true}} | []',
		'focused/pointer': 'ready/focused | accepted | {"focus":{"kind":"focused","visible":false}} | []',
		blurred: 'ready/labelled | accepted | {"touched":true} | [{"type":"emit-touched"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'value-input-changed': 'destroyed | ignored | {} | []',
		'value-input-changed/same': 'destroyed | ignored | {} | []',
		'value-input-changed/undefined': 'destroyed | ignored | {} | []',
		'default-value-input-changed': 'destroyed | ignored | {} | []',
		'disabled-input-changed': 'destroyed | ignored | {} | []',
		'disabled-input-changed/off': 'destroyed | ignored | {} | []',
		'readonly-input-changed': 'destroyed | ignored | {} | []',
		'readonly-input-changed/off': 'destroyed | ignored | {} | []',
		'id-input-changed': 'destroyed | ignored | {} | []',
		initialised: 'destroyed | ignored | {} | []',
		rendered: 'destroyed | ignored | {} | []',
		'label-resolved': 'destroyed | ignored | {} | []',
		'label-resolved/none': 'destroyed | ignored | {} | []',
		'form-value-written': 'destroyed | ignored | {} | []',
		'form-disabled-changed': 'destroyed | ignored | {} | []',
		'form-disabled-changed/off': 'destroyed | ignored | {} | []',
		'form-change-registered': 'destroyed | ignored | {} | []',
		'form-touch-registered': 'destroyed | ignored | {} | []',
		'change-proposed': 'destroyed | ignored | {} | []',
		'change-proposed/same': 'destroyed | ignored | {} | []',
		'change-canceled': 'destroyed | ignored | {} | []',
		'change-canceled/stale': 'destroyed | ignored | {} | []',
		'change-announced': 'destroyed | ignored | {} | []',
		'change-announced/stale': 'destroyed | ignored | {} | []',
		'program-value-set': 'destroyed | ignored | {} | []',
		focused: 'destroyed | ignored | {} | []',
		'focused/pointer': 'destroyed | ignored | {} | []',
		blurred: 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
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
		let focusKinds: string[] = [];
		let pendingKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('form-control-next/src/lib/model/brn-form-control-model.ts');
			stateKinds = declared(source, 'BrnFormControlState', 'kind');
			focusKinds = declared(source, 'BrnFormControlFocus', 'kind');
			pendingKinds = declared(source, 'BrnFormControlPending', 'kind');
			eventTypes = declared(source, 'BrnFormControlEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, every focus kind and every pending kind', () => {
			const rows = Object.keys(table);
			expect(stateKinds).toEqual(['configuring', 'destroyed', 'ready']);
			for (const kind of stateKinds) expect(rows).toContain(kind);
			expect(focusKinds).toEqual(['blurred', 'focused']);
			expect(rows).toContain('ready/focused');
			expect(pendingKinds).toEqual(['none', 'proposed']);
			expect(rows).toContain('ready/pending');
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

describe('change-announced', () => {
	const pending: TestState = {
		...ready,
		proposals: PENDING_ID,
		pending: { kind: 'proposed', id: PENDING_ID, value: true },
	};

	test('a controlled control announces the change and keeps its value until the input brings it', () => {
		const step = nextBrnFormControlState(
			{ ...pending, mode: 'controlled' },
			{ type: 'change-announced', id: PENDING_ID },
			context,
		);
		expect(step.state.value).toBe(false);
		expect(step.state.pending).toEqual({ kind: 'none' });
		expect(step.commands).toEqual([{ type: 'emit-change', value: true }]);
		const brought = nextBrnFormControlState(step.state, { type: 'value-input-changed', value: true }, context);
		expect(brought.state.value).toBe(true);
		expect(brought.commands).toEqual([]);
	});

	test('a control bound to a form takes the value and reports it to the form before it emits', () => {
		const step = nextBrnFormControlState(
			{ ...pending, changeListener: CHANGE_LISTENER },
			{ type: 'change-announced', id: PENDING_ID },
			context,
		);
		expect(step.state.value).toBe(true);
		expect(step.commands).toEqual([
			{ type: 'report-change', listener: CHANGE_LISTENER, value: true },
			{ type: 'emit-change', value: true },
		]);
	});

	test('a controlled control bound to a form takes the value, because the form does not write it back', () => {
		const step = nextBrnFormControlState(
			{ ...pending, mode: 'controlled', changeListener: CHANGE_LISTENER },
			{ type: 'change-announced', id: PENDING_ID },
			context,
		);
		expect(step.state.value).toBe(true);
	});

	test('a canceled proposal is not applied when its announcement ends', () => {
		const canceled = nextBrnFormControlState(pending, { type: 'change-canceled', id: PENDING_ID }, context);
		const announced = nextBrnFormControlState(canceled.state, { type: 'change-announced', id: PENDING_ID }, context);
		expect(announced.state.value).toBe(false);
		expect(announced.commands).toEqual([]);
		expect(announced.result.decision).toBe('ignored');
	});

	test('a cancel that arrives after the change was applied changes nothing', () => {
		const announced = nextBrnFormControlState(pending, { type: 'change-announced', id: PENDING_ID }, context);
		const late = nextBrnFormControlState(announced.state, { type: 'change-canceled', id: PENDING_ID }, context);
		expect(late.state.value).toBe(true);
		expect(late.result.decision).toBe('ignored');
	});
});

describe('default-value-input-changed', () => {
	test('the value the form wrote first is kept when the default arrives after it', () => {
		const written = nextBrnFormControlState(starts.configuring, { type: 'form-value-written', value: true }, context);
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
		expect(defaulted.state.value).toBe(true);
	});

	test('the controlled value wins over the default whichever arrives first', () => {
		const controlled = nextBrnFormControlState(
			starts.configuring,
			{ type: 'value-input-changed', value: false },
			context,
		);
		const first = nextBrnFormControlState(
			controlled.state,
			{ type: 'default-value-input-changed', value: true },
			context,
		);
		expect(first.state.value).toBe(false);
		const defaulted = nextBrnFormControlState(
			starts.configuring,
			{ type: 'default-value-input-changed', value: true },
			context,
		);
		const second = nextBrnFormControlState(defaulted.state, { type: 'value-input-changed', value: false }, context);
		expect(second.state.value).toBe(false);
		expect(second.state.initialValue).toBe(false);
	});
});
