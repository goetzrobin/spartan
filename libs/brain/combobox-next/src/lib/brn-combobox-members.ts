import { Injector, type Provider, inject, untracked } from '@angular/core';
import { type BrnFormControlMembersConfig, provideBrnFormControlMembers } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from '@spartan-ng/brain/select-next';
import { BRN_COMBOBOX_OPTIONS } from './brn-combobox-options';
import { brnComboboxFocusElement } from './brn-combobox-runner';
import { BrnComboboxStore } from './brn-combobox-store';
import { brnComboboxFocusTargetOf } from './model/brn-combobox-hidden-input';

function brnComboboxMembersConfig(): BrnFormControlMembersConfig {
	const injector = inject(Injector);
	const options = inject(BRN_COMBOBOX_OPTIONS);
	const target = (): HTMLElement | null => {
		const store = injector.get(BrnComboboxStore);
		const placement = untracked(store.inputInsidePopup) ? 'in-popup' : 'beside-trigger';
		return brnComboboxFocusElement(brnComboboxFocusTargetOf(placement), store);
	};
	return {
		formValue: () => {
			const store = injector.get(BrnComboboxStore);
			const serialize = (value: unknown): string => brnSelectStringValue(value, options.itemToStringValue());
			return store.multiple() ? store.selectedValues().map(serialize) : serialize(store.control.value());
		},
		focusTarget: target,
	};
}

export function provideBrnComboboxMembers(): Provider[] {
	return provideBrnFormControlMembers(brnComboboxMembersConfig);
}
