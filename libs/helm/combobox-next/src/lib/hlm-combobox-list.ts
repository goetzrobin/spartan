import { Directive } from '@angular/core';
import { BrnComboboxList } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxList],hlm-combobox-list',
	exportAs: 'hlmComboboxList',
	hostDirectives: [{ directive: BrnComboboxList, inputs: ['id'] }],
	host: { 'data-slot': 'combobox-list' },
})
export class HlmComboboxList {
	constructor() {
		classes(() => 'spartan-combobox-list overflow-y-auto overscroll-contain');
	}
}
