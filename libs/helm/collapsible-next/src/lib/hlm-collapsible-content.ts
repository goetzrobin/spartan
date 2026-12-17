import { Directive } from '@angular/core';
import { BrnCollapsiblePanel } from '@spartan-ng/brain/collapsible-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmCollapsibleContent],hlm-collapsible-content',
	exportAs: 'hlmCollapsibleContent',
	hostDirectives: [{ directive: BrnCollapsiblePanel, inputs: ['id', 'hiddenUntilFound'] }],
	host: { 'data-slot': 'collapsible-content' },
})
export class HlmCollapsibleContent {
	constructor() {
		classes(() => 'block');
	}
}
