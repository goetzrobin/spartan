import { Directive } from '@angular/core';
import { BrnMessageScrollerContent } from '@spartan-ng/brain/message-scroller-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmMessageScrollerContent],hlm-message-scroller-content',
	exportAs: 'hlmMessageScrollerContent',
	hostDirectives: [
		{
			directive: BrnMessageScrollerContent,
			inputs: ['aria-relevant', 'spacerClassName'],
		},
	],
	host: {
		'data-slot': 'message-scroller-content',
	},
})
export class HlmMessageScrollerContent {
	constructor() {
		classes(() => 'spartan-message-scroller-content flex h-max min-h-full flex-col');
	}
}
