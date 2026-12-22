import { Directive } from '@angular/core';
import { BrnMessageScrollerProvider } from '@spartan-ng/brain/message-scroller-next';

@Directive({
	selector: '[hlmMessageScrollerProvider]',
	exportAs: 'hlmMessageScrollerProvider',
	hostDirectives: [
		{
			directive: BrnMessageScrollerProvider,
			inputs: [
				'autoScroll',
				'defaultScrollPosition',
				'scrollEdgeThreshold',
				'scrollPreviousItemPeek',
				'scrollMargin',
				'releasedRoom',
			],
		},
	],
	host: {
		style: 'display: contents',
	},
})
export class HlmMessageScrollerProvider {}
