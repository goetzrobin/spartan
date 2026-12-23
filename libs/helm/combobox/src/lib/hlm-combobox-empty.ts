import { Directive } from '@angular/core';
import { BrnComboboxEmpty } from '@spartan-ng/brain/combobox';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxEmpty],hlm-combobox-empty',
	exportAs: 'hlmComboboxEmpty',
	hostDirectives: [BrnComboboxEmpty],
	host: { 'data-slot': 'combobox-empty' },
})
export class HlmComboboxEmpty {
	constructor() {
		classes('spartan-combobox-empty');
	}
}
