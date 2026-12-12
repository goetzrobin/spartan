import { Directive } from '@angular/core';
import { BrnTabsContent } from '@spartan-ng/brain/tabs-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmTabsContent]',
	exportAs: 'hlmTabsContent',
	hostDirectives: [{ directive: BrnTabsContent, inputs: ['brnTabsContent: hlmTabsContent', 'id'] }],
	host: {
		'data-slot': 'tabs-content',
	},
})
export class HlmTabsContent {
	constructor() {
		classes(() => 'flex-1 text-sm outline-none');
	}
}
