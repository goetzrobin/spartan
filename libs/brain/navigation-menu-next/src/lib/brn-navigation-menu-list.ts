import { Directive, booleanAttribute, inject, input } from '@angular/core';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { brnNavigationMenuListKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';

@Directive({
	selector: '[brnNavigationMenuList]',
	exportAs: 'brnNavigationMenuList',
	host: {
		'[attr.data-orientation]': '_menu.settings.orientation()',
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
	protected onKeyDown(event: KeyboardEvent): void {
		if (this._menu.level === 'nested') return;
		const stops = this._menu.listStops();
		const current = stops.findIndex((stop) => stop.element === event.target);
		if (current === -1) return;
		const rtl = getComputedStyle(this._menu.element).direction === 'rtl';
		const move = brnNavigationMenuListKey(event.key, { orientation: this._menu.settings.orientation(), rtl });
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
