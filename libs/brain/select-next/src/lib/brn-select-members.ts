import { Injector, type Provider, inject } from '@angular/core';
import { type BrnFormControlMembersConfig, provideBrnFormControlMembers } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from './brn-select-labels';
import { BRN_SELECT_OPTIONS } from './brn-select-options';
import { BrnSelectStore } from './brn-select-store';

function brnSelectMembersConfig(): BrnFormControlMembersConfig {
	const injector = inject(Injector);
	const options = inject(BRN_SELECT_OPTIONS);
	const trigger = (): HTMLElement | null => injector.get(BrnSelectStore).popover.parts.triggerElements()[0] ?? null;
	return {
		formValue: () => {
			const store = injector.get(BrnSelectStore);
			const serialize = (value: unknown): string => brnSelectStringValue(value, options.itemToStringValue());
			return store.multiple() ? store.selectedValues().map(serialize) : serialize(store.control.value());
		},
		focusTarget: trigger,
	};
}

export function provideBrnSelectMembers(): Provider {
	return provideBrnFormControlMembers(brnSelectMembersConfig);
}
