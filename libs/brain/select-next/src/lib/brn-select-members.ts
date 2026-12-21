import { type EmbeddedViewRef, Injector, type Provider, ViewContainerRef, inject, untracked } from '@angular/core';
import {
	BRN_FORM_CONTROL_MEMBERS,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
} from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from './brn-select-labels';
import { BRN_SELECT_OPTIONS } from './brn-select-options';
import { BrnSelectStore } from './brn-select-store';

const MEMBER_KEY = 'select';

function hiddenInputOf(container: ViewContainerRef): HTMLInputElement | null {
	const view = container.get(0) as EmbeddedViewRef<unknown> | null;
	const host = view?.rootNodes.find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
	return host?.querySelector('input') ?? null;
}

function brnSelectMembers(): BrnFormControlMembers {
	const container = inject(ViewContainerRef);
	const injector = inject(Injector);
	const options = inject(BRN_SELECT_OPTIONS);
	const trigger = (): HTMLElement | null => injector.get(BrnSelectStore).popover.parts.triggerElements()[0] ?? null;
	return {
		memberInputs: (): readonly BrnFormControlMemberInput[] => {
			const input = hiddenInputOf(container);
			return input === null ? [] : [{ key: MEMBER_KEY, input, target: trigger() }];
		},
		formValue: (): unknown =>
			untracked(() => {
				const store = injector.get(BrnSelectStore);
				const serialize = (value: unknown): string => brnSelectStringValue(value, options.itemToStringValue());
				return store.multiple() ? store.selectedValues().map(serialize) : serialize(store.control.value());
			}),
		focusTarget: (): HTMLElement | null => trigger(),
	};
}

export function provideBrnSelectMembers(): Provider {
	return { provide: BRN_FORM_CONTROL_MEMBERS, useFactory: brnSelectMembers };
}
