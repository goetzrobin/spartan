import { Directive } from '@angular/core';
import { BrnAccordionPresence } from '@spartan-ng/brain/accordion-next';

@Directive({
	selector: 'ng-template[hlmAccordionPresence]',
	exportAs: 'hlmAccordionPresence',
	hostDirectives: [
		{
			directive: BrnAccordionPresence,
			inputs: ['brnAccordionPresenceKeepMounted: hlmAccordionPresenceKeepMounted'],
		},
	],
})
export class HlmAccordionPresence {}
