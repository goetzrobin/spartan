import { Directive, ElementRef, booleanAttribute, inject, input } from '@angular/core';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { brnNavigationMenuListKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';

export interface BrnNavigationMenuStop {
	readonly element: HTMLElement;
	disabled(): boolean;
}

function inDocumentOrder(a: BrnNavigationMenuStop, b: BrnNavigationMenuStop): number {
	return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

@Directive({
	selector: '[brnNavigationMenuList]',
	exportAs: 'brnNavigationMenuList',
	host: {
		'[attr.data-orientation]': '_menu.orientation()',
		'[attr.data-open]': '_menu.isOpen() ? "" : null',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnNavigationMenuList {
	public readonly loopFocus = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brnNavigationMenuList',
		'brnNavigationMenu',
	);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private _stops: BrnNavigationMenuStop[] = [];

	public register(stop: BrnNavigationMenuStop): () => void {
		this._stops.push(stop);
		return () => {
			this._stops = this._stops.filter((other) => other !== stop);
		};
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const stops = this._stops.filter((stop) => this._element.contains(stop.element)).sort(inDocumentOrder);
		const current = stops.findIndex((stop) => stop.element === event.target);
		if (current === -1) return;
		const rtl = getComputedStyle(this._menu.popover.element).direction === 'rtl';
		const move = brnNavigationMenuListKey(event.key, { orientation: this._menu.orientation(), rtl });
		if (move === null) return;
		event.preventDefault();
		event.stopPropagation();
		const index = brnNavigationMenuTarget(
			stops.map((stop) => stop.disabled()),
			current,
			move,
			this.loopFocus(),
		);
		stops[index]?.element.focus();
	}
}
