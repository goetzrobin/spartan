import { Directive } from '@angular/core';
import { BrnAccordionPanelLazy } from '@spartan-ng/brain/accordion-next';

@Directive({
	selector: 'ng-template[hlmAccordionContentLazy]',
	exportAs: 'hlmAccordionContentLazy',
	hostDirectives: [BrnAccordionPanelLazy],
})
export class HlmAccordionContentLazy {}
