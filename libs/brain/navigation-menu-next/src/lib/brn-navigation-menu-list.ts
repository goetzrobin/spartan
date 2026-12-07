import { Directive, ElementRef, booleanAttribute, inject, input } from '@angular/core';
import { BrnNavigationMenu, type BrnNavigationMenuStop, brnNavigationMenuParent } from './brn-navigation-menu';
import { brnNavigationMenuListKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';

export type { BrnNavigationMenuStop } from './brn-navigation-menu';

export function brnNavigationMenuInDocumentOrder(a: BrnNavigationMenuStop, b: BrnNavigationMenuStop): number {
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
	protected onKeyDown(event: KeyboardEvent): void {
		if (this._menu.parent !== null) return;
		const stops = this._menu
			.root()
			.stops()
			.filter((stop) => this._element.contains(stop.element))
			.sort(brnNavigationMenuInDocumentOrder);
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
