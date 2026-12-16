import { Directive } from '@angular/core';
import { BrnAccordion } from '@spartan-ng/brain/accordion-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAccordion],hlm-accordion',
	exportAs: 'hlmAccordion',
	hostDirectives: [
		{
			directive: BrnAccordion,
			inputs: [
				'multiple',
				'orientation',
				'disabled',
				'collapsible',
				'arrowKeyNavigation',
				'value',
				'defaultValue',
				'hiddenUntilFound',
				'keepMounted',
			],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
	host: {
		'data-slot': 'accordion',
	},
})
export class HlmAccordion {
	constructor() {
		classes(() => 'spartan-accordion flex w-full flex-col');
	}
}
