import { Directive, inject } from '@angular/core';
import { BRN_COMBOBOX_IN_POPUP, BrnComboboxInputGroup } from '@spartan-ng/brain/combobox-next';
import { buttonVariants } from '@spartan-ng/helm/button';
import { HlmInputGroup } from '@spartan-ng/helm/input-group';
import { classes } from '@spartan-ng/helm/utils';
import { HlmComboboxChips } from './hlm-combobox-chips';

function injectInPopup(): boolean {
	return inject(BRN_COMBOBOX_IN_POPUP, { optional: true }) !== null;
}

@Directive({
	selector: '[hlmComboboxInputGroup],hlm-combobox-input-group',
	exportAs: 'hlmComboboxInputGroup',
	hostDirectives: [BrnComboboxInputGroup, HlmInputGroup],
})
export class HlmComboboxInputGroup {
	public readonly inPopup = injectInPopup();

	constructor() {
		classes(() => 'w-auto');
	}
}

/** Whether the part sits right in a box: chips around it are its box instead, and a popup starts anew. */
export function injectHlmComboboxInInputGroup(): boolean {
	const group = inject(HlmComboboxInputGroup, { optional: true });
	if (group === null || inject(HlmComboboxChips, { optional: true }) !== null) return false;
	return group.inPopup === injectInPopup();
}

export function hlmComboboxInputGroupButtonClasses(): readonly string[] {
	return [
		buttonVariants({ variant: 'ghost' }),
		'spartan-input-group-button flex items-center shadow-none',
		'spartan-input-group-button-size-icon-xs',
	];
}
