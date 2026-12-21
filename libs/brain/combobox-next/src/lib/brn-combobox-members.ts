import { type EmbeddedViewRef, Injector, type Provider, ViewContainerRef, inject, untracked } from '@angular/core';
import {
	BRN_FORM_CONTROL_MEMBERS,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
} from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from '@spartan-ng/brain/select-next';
import { BRN_COMBOBOX_OPTIONS } from './brn-combobox-options';
import { BrnComboboxStore } from './brn-combobox-store';

const MEMBER_KEY = 'combobox';

function hiddenInputOf(container: ViewContainerRef): HTMLInputElement | null {
	for (let index = 0; index < container.length; index++) {
		const view = container.get(index) as EmbeddedViewRef<unknown> | null;
		const host = view?.rootNodes.find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
		const input = host?.matches('brn-combobox-inputs') ? host.querySelector('input') : null;
		if (input !== null && input !== undefined) return input;
	}
	return null;
}

function brnComboboxMembers(): BrnFormControlMembers {
	const container = inject(ViewContainerRef);
	const injector = inject(Injector);
	const options = inject(BRN_COMBOBOX_OPTIONS);
	const target = (): HTMLElement | null => {
		const store = injector.get(BrnComboboxStore);
		const input = untracked(store.inputInsidePopup) ? null : store.input();
		return input ?? store.trigger();
	};
	return {
		memberInputs: (): readonly BrnFormControlMemberInput[] => {
			const input = hiddenInputOf(container);
			return input === null ? [] : [{ key: MEMBER_KEY, input, target: target() }];
		},
		formValue: (): unknown =>
			untracked(() => {
				const store = injector.get(BrnComboboxStore);
				const serialize = (value: unknown): string => brnSelectStringValue(value, options.itemToStringValue());
				return store.multiple() ? store.selectedValues().map(serialize) : serialize(store.control.value());
			}),
		focusTarget: (): HTMLElement | null => target(),
	};
}

export function provideBrnComboboxMembers(): Provider {
	return { provide: BRN_FORM_CONTROL_MEMBERS, useFactory: brnComboboxMembers };
}
