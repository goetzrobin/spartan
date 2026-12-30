import { Directive } from '@angular/core';
import { BrnComboboxClear, BrnComboboxEmptyRegion } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';
import { hlmComboboxInputGroupButton, injectHlmComboboxInInputGroup } from './hlm-combobox-box';

@Directive({
	selector: '[hlmComboboxEmpty],hlm-combobox-empty',
	exportAs: 'hlmComboboxEmpty',
	hostDirectives: [BrnComboboxEmptyRegion],
	host: { 'data-slot': 'combobox-empty' },
})
export class HlmComboboxEmpty {
	constructor() {
		classes(() => 'spartan-combobox-empty');
	}
}

@Directive({
	selector: 'button[hlmComboboxClear]',
	exportAs: 'hlmComboboxClear',
	hostDirectives: [{ directive: BrnComboboxClear, inputs: ['disabled', 'tabindex'] }],
	host: { 'data-slot': 'combobox-clear' },
})
export class HlmComboboxClear {
	private readonly _inGroup = injectHlmComboboxInInputGroup();

	constructor() {
		classes(() => (this._inGroup ? hlmComboboxInputGroupButton() : []));
	}
}
