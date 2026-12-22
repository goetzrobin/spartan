import { Directive } from '@angular/core';
import { BrnComboboxClear, BrnComboboxEmptyRegion } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';
import { hlmComboboxInputGroupButtonClasses, injectHlmComboboxInInputGroup } from './hlm-combobox-input-group';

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
	hostDirectives: [{ directive: BrnComboboxClear, inputs: ['disabled'] }],
	host: { 'data-slot': 'combobox-clear' },
})
export class HlmComboboxClear {
	private readonly _inGroup = injectHlmComboboxInInputGroup();

	constructor() {
		classes(() => (this._inGroup ? hlmComboboxInputGroupButtonClasses() : []));
	}
}
