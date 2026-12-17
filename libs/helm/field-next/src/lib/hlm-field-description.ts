import { Directive } from '@angular/core';
import { BrnFieldDescription } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmFieldDescription],hlm-field-description',
	exportAs: 'hlmFieldDescription',
	hostDirectives: [{ directive: BrnFieldDescription, inputs: ['id'] }],
	host: { 'data-slot': 'field-description' },
})
export class HlmFieldDescription {
	constructor() {
		classes(() => [
			'spartan-field-description leading-normal font-normal group-has-data-horizontal/field:text-balance',
			'last:mt-0 nth-last-2:-mt-1',
			'[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4',
		]);
	}
}
