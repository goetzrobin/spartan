import { Directive } from '@angular/core';
import { BrnCollapsibleTrigger } from '@spartan-ng/brain/collapsible-next';

@Directive({
	selector: 'button[hlmCollapsibleTrigger]',
	exportAs: 'hlmCollapsibleTrigger',
	hostDirectives: [{ directive: BrnCollapsibleTrigger, inputs: ['type', 'disabled'] }],
	host: { 'data-slot': 'collapsible-trigger' },
})
export class HlmCollapsibleTrigger {}
