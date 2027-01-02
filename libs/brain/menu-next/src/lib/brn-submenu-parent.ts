import { inject } from '@angular/core';
import { BRN_MENU_PARENT, type BrnMenuStore } from './brn-menu-store';

export function brnSubmenuParent(): BrnMenuStore {
	const parent = inject(BRN_MENU_PARENT);
	if (parent === null) {
		throw new Error(
			'BrnMenu: brnSubmenuTrigger must be placed inside an element with brnSubmenu. ' +
				'It opens the submenu it is placed in. ' +
				'Fix: wrap it in an element with `brnSubmenu`.',
		);
	}
	return parent;
}
