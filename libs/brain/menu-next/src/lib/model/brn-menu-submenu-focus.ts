import type { BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type { BrnMenuEvent } from './brn-menu-model';

/** The item whose submenu has the focus after an event, before a new highlight takes it back. */
export function brnMenuSubmenuFocused<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): Item | null {
	switch (event.type) {
		case 'submenu-activated':
		case 'submenu-entered': {
			return focus.filter.kind === 'open' ? event.item : null;
		}
		case 'submenu-left':
		case 'focused-submenu-closed':
		case 'focused-submenu-trigger-pointed':
		case 'input-focused':
		case 'opened':
		case 'closed':
		case 'hidden':
		case 'destroyed': {
			return null;
		}
		case 'item-hidden':
		case 'item-unregistered': {
			return focus.inSubmenu === event.item ? null : focus.inSubmenu;
		}
		case 'filter':
		case 'item-registered':
		case 'opening':
		case 'popup-mounted':
		case 'rendered':
		case 'key-moved':
		case 'typed':
		case 'item-focused':
		case 'item-blurred':
		case 'pointer-left-item':
		case 'trigger-pointer-left':
		case 'pointer-entered':
		case 'pointer-moved':
		case 'popup-pointer-moved':
		case 'popup-pointer-left':
		case 'submenu-pointer-entered':
		case 'popup-unmounted':
		case 'rest-elapsed':
		case 'idle-elapsed':
		case 'input-rendered':
		case 'input-removed':
		case 'input-key-pressed':
		case 'input-focus-asked':
		case 'input-focus-returned':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return focus.inSubmenu;
		}
	}
}
