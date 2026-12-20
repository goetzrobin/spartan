import { Directive } from '@angular/core';
import { BrnComboboxGroup, BrnComboboxGroupLabel } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxGroup],hlm-combobox-group',
	exportAs: 'hlmComboboxGroup',
	hostDirectives: [{ directive: BrnComboboxGroup, inputs: ['items'] }],
	host: { 'data-slot': 'combobox-group' },
})
export class HlmComboboxGroup {
	constructor() {
		classes(() => 'data-hidden:hidden');
	}
}

@Directive({
	selector: '[hlmComboboxLabel],hlm-combobox-label',
	exportAs: 'hlmComboboxLabel',
	hostDirectives: [{ directive: BrnComboboxGroupLabel, inputs: ['id', 'aria-hidden'] }],
	host: { 'data-slot': 'combobox-label' },
})
export class HlmComboboxLabel {
	constructor() {
		classes(() => 'spartan-combobox-label');
	}
}
