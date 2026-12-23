import { Directive } from '@angular/core';
import { BrnComboboxTrigger } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'button[hlmComboboxTrigger]',
	exportAs: 'hlmComboboxTrigger',
	hostDirectives: [{ directive: BrnComboboxTrigger, inputs: ['id', 'disabled', 'aria-invalid'] }],
	host: { 'data-slot': 'combobox-trigger' },
})
export class HlmComboboxTrigger {
	constructor() {
		classes(() => 'spartan-combobox-trigger');
	}
}
