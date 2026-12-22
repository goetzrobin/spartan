import { inject, Injector, type Provider, untracked } from '@angular/core';
import { type BrnFormControlMembersConfig, provideBrnFormControlMembers } from '@spartan-ng/brain/form-control-next';
import { BrnDatePickerStore } from './brn-date-picker-store';

function brnDatePickerMembersConfig(): BrnFormControlMembersConfig {
	const injector = inject(Injector);
	return {
		formValue: () => untracked(injector.get(BrnDatePickerStore).submission),
		focusTarget: () => injector.get(BrnDatePickerStore).focusTarget(),
	};
}

export function provideBrnDatePickerMembers(): Provider[] {
	return provideBrnFormControlMembers(brnDatePickerMembersConfig);
}
