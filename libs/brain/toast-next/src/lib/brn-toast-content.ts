import { computed, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { injectBrnToastRoot } from './brn-toast-root';

@Directive({
	selector: '[brnToastContent],brn-toast-content',
	exportAs: 'brnToastContent',
	host: {
		'[attr.data-expanded]': '_root.expanded() ? "" : null',
		'[attr.data-behind]': '_behind() ? "" : null',
	},
})
export class BrnToastContent {
	protected readonly _root = injectBrnToastRoot('BrnToastContent');
	protected readonly _behind = computed(() => this._root.visibleIndex() > 0);

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		if (typeof ResizeObserver !== 'function' || typeof MutationObserver !== 'function') return;
		const measure = () => {
			this._root.measure();
		};
		const resize = new ResizeObserver(measure);
		const mutation = new MutationObserver(measure);
		resize.observe(element);
		mutation.observe(element, { childList: true, subtree: true, characterData: true });
		inject(DestroyRef).onDestroy(() => {
			resize.disconnect();
			mutation.disconnect();
		});
	}
}
