import { Directive } from '@angular/core';
import { BrnAccordionItem } from '@spartan-ng/brain/accordion-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAccordionItem],hlm-accordion-item',
	exportAs: 'hlmAccordionItem',
	hostDirectives: [
		{
			directive: BrnAccordionItem,
			inputs: ['value', 'disabled', 'isOpened'],
			outputs: ['openedChange', 'stateChange', 'openedChangeDetails'],
		},
	],
	host: {
		'data-slot': 'accordion-item',
	},
})
export class HlmAccordionItem {
	constructor() {
		classes(() => 'spartan-accordion-item flex flex-col');
	}
}
