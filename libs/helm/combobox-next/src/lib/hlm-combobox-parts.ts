import { Directive } from '@angular/core';
import { BrnComboboxClear, BrnComboboxEmpty } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxEmpty],hlm-combobox-empty',
	exportAs: 'hlmComboboxEmpty',
	hostDirectives: [BrnComboboxEmpty],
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
export class HlmComboboxClear {}
