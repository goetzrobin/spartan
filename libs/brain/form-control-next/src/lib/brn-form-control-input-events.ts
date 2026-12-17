import type { SimpleChanges } from '@angular/core';
import type { BrnFormControl } from './brn-form-control';
import type { BrnFormControlProgramEvent } from './brn-form-control-token';

export function brnFormControlInputEvents<Value>(
	control: BrnFormControl<Value>,
	changes: SimpleChanges<BrnFormControl<Value>>,
): readonly BrnFormControlProgramEvent<Value>[] {
	const events: BrnFormControlProgramEvent<Value>[] = [];
	if (changes.valueInput !== undefined) events.push({ type: 'value-input-changed', value: control.valueInput() });
	if (changes.defaultValue !== undefined) {
		events.push({ type: 'default-value-input-changed', value: control.defaultValue() });
	}
	if (changes.disabledInput !== undefined) {
		events.push({ type: 'disabled-input-changed', disabled: control.disabledInput() });
	}
	if (changes.readonlyInput !== undefined) {
		events.push({ type: 'readonly-input-changed', readonly: control.readonlyInput() });
	}
	if (changes.id !== undefined) events.push({ type: 'id-input-changed' });
	return events;
}
