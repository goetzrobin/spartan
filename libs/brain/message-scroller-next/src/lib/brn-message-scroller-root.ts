import { computed, Directive } from '@angular/core';
import { injectBrnMessageScrollerHost } from './brn-message-scroller-token';
import { brnMessageScrollerScrollableAttribute } from './model/brn-message-scroller-derived';

@Directive({
	selector: '[brnMessageScroller],brn-message-scroller',
	exportAs: 'brnMessageScroller',
	host: {
		'[attr.data-scrollable]': '_scrollable()',
		'[attr.data-autoscrolling]': '_scroller.autoscrolling() ? "" : null',
	},
})
export class BrnMessageScrollerRoot {
	protected readonly _scroller = injectBrnMessageScrollerHost('Root');
	protected readonly _scrollable = computed(() => brnMessageScrollerScrollableAttribute(this._scroller.scrollable()));
}
