import { computed, Directive } from '@angular/core';
import { injectBrnMessageScrollerEngine } from './brn-message-scroller-engine';
import {
	brnMessageScrollerAutoscrolling,
	brnMessageScrollerPendingScroll,
	brnMessageScrollerScrollable,
	brnMessageScrollerScrollableAttribute,
} from './model/brn-message-scroller-derived';

@Directive({
	selector: '[brnMessageScroller],brn-message-scroller',
	exportAs: 'brnMessageScroller',
	host: {
		'[attr.data-scrollable]': '_scrollable()',
		'[attr.data-autoscrolling]': '_autoscrolling() ? "" : null',
		'[attr.data-pending-scroll]': '_pendingScroll() ? "" : null',
	},
})
export class BrnMessageScrollerRoot {
	private readonly _engine = injectBrnMessageScrollerEngine('Root');
	protected readonly _scrollable = computed(() =>
		brnMessageScrollerScrollableAttribute(brnMessageScrollerScrollable(this._engine.machine())),
	);
	protected readonly _pendingScroll = computed(() => brnMessageScrollerPendingScroll(this._engine.machine()));
	protected readonly _autoscrolling = computed(() => brnMessageScrollerAutoscrolling(this._engine.machine()));
}
