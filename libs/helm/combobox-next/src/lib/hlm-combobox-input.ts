import { Directive } from '@angular/core';
import { BrnComboboxInput } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'input[hlmComboboxInput]',
	exportAs: 'hlmComboboxInput',
	hostDirectives: [{ directive: BrnComboboxInput, inputs: ['id', 'disabled', 'aria-invalid'] }],
	host: { 'data-slot': 'combobox-input' },
})
export class HlmComboboxInput {
	constructor() {
		classes(() => 'w-auto');
	}
}
