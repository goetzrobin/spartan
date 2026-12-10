import { Directive } from '@angular/core';
import { BrnAccordionContentLazy } from '@spartan-ng/brain/accordion-next';

@Directive({
	selector: 'ng-template[hlmAccordionContentLazy]',
	exportAs: 'hlmAccordionContentLazy',
	hostDirectives: [BrnAccordionContentLazy],
})
export class HlmAccordionContentLazy {}
