import type { BrnMenuSubmenuFocus, BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type { BrnMenuEvent } from './brn-menu-model';

const NONE = { kind: 'none' } as const;

function without<Item>(focus: BrnMenuSubmenuFocus<Item>, item: Item): BrnMenuSubmenuFocus<Item> {
	return focus.kind !== 'none' && focus.item === item ? NONE : focus;
}

/** Whether a submenu has the focus after an event. A key or an edit in the input shows that the focus is in the input. */
export function brnMenuSubmenuFocused<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): BrnMenuSubmenuFocus<Item> {
	switch (event.type) {
		case 'submenu-activated': {
			return focus.filter.kind === 'open' ? { kind: 'awaited', item: event.item } : NONE;
		}
		case 'submenu-entered': {
			return focus.filter.kind === 'open' ? { kind: 'inside', item: event.item } : NONE;
		}
		case 'filter': {
			return event.event.type === 'input-edited' ? NONE : focus.submenuFocus;
		}
		case 'submenu-left':
		case 'focused-submenu-trigger-pointed':
		case 'input-focused':
		case 'input-key-pressed':
		case 'opened':
		case 'closed':
		case 'hidden':
		case 'destroyed': {
			return NONE;
		}
		case 'submenu-closed':
		case 'item-hidden':
		case 'item-unregistered': {
			return without(focus.submenuFocus, event.item);
		}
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
		case 'input-focus-asked':
		case 'input-focus-returned':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return focus.submenuFocus;
		}
	}
}
