import { Directive } from '@angular/core';
import { BrnCollapsibleContent } from '@spartan-ng/brain/collapsible-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmCollapsibleContent],hlm-collapsible-content',
	exportAs: 'hlmCollapsibleContent',
	hostDirectives: [{ directive: BrnCollapsibleContent, inputs: ['id', 'hiddenUntilFound'] }],
	host: { 'data-slot': 'collapsible-content' },
})
export class HlmCollapsibleContent {
	constructor() {
		classes(() => 'block');
	}
}
