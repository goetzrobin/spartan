import { Directive } from '@angular/core';
import { BrnFieldset } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'fieldset[hlmFieldSet]',
	exportAs: 'hlmFieldSet',
	hostDirectives: [{ directive: BrnFieldset, inputs: ['disabled', 'aria-labelledby'] }],
	host: { 'data-slot': 'field-set' },
})
export class HlmFieldSet {
	constructor() {
		classes(() => 'spartan-field-set flex flex-col');
	}
}
