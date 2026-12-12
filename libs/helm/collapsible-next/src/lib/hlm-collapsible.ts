import { Directive } from '@angular/core';
import { BrnCollapsible } from '@spartan-ng/brain/collapsible-next';

@Directive({
	selector: '[hlmCollapsible],hlm-collapsible',
	exportAs: 'hlmCollapsible',
	hostDirectives: [
		{
			directive: BrnCollapsible,
			inputs: ['expanded', 'defaultExpanded', 'disabled', 'orientation'],
			outputs: ['expandedChange', 'expandedChangeDetails'],
		},
	],
	host: { 'data-slot': 'collapsible' },
})
export class HlmCollapsible {}
