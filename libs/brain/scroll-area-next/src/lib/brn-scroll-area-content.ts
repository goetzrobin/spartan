import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { BRN_SCROLL_AREA_CONTENT_CLASS, brnObserveScrollAreaResize } from './brn-scroll-area-dom';
import { injectBrnScrollArea, injectBrnScrollAreaViewport } from './brn-scroll-area-token';

@Directive({
	selector: '[brnScrollAreaContent],brn-scroll-area-content',
	exportAs: 'brnScrollAreaContent',
	host: {
		role: 'presentation',
		class: BRN_SCROLL_AREA_CONTENT_CLASS,
		'[style.min-width]': '"fit-content"',
		'[attr.data-scrolling]': '_root.scrolling() ? "" : null',
		'[attr.data-has-overflow-x]': '_root.hidden().horizontal ? null : ""',
		'[attr.data-has-overflow-y]': '_root.hidden().vertical ? null : ""',
		'[attr.data-overflow-x-start]': '_root.edges().xStart ? "" : null',
		'[attr.data-overflow-x-end]': '_root.edges().xEnd ? "" : null',
		'[attr.data-overflow-y-start]': '_root.edges().yStart ? "" : null',
		'[attr.data-overflow-y-end]': '_root.edges().yEnd ? "" : null',
	},
})
export class BrnScrollAreaContent {
	protected readonly _root = injectBrnScrollArea('Content');
	private readonly _viewport = injectBrnScrollAreaViewport();
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	constructor() {
		brnObserveScrollAreaResize(
			this.element,
			(stop) => this._destroyRef.onDestroy(stop),
			() => {
				this._viewport.remeasure();
			},
		);
	}
}
