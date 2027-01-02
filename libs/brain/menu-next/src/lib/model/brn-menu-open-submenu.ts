import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import type { BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type { BrnMenuEvent } from './brn-menu-model';

export function brnMenuClosedByHighlight(closed: BrnPopoverChangeReason): boolean {
	return closed === 'none' || closed === 'trigger-hover' || closed === 'sibling-open';
}

export function brnMenuOpenSubmenu<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): Item | null {
	switch (event.type) {
		case 'submenu-opened': {
			return event.item;
		}
		case 'submenu-closed':
		case 'submenu-hidden':
		case 'item-unregistered': {
			return focus.openSubmenu === event.item ? null : focus.openSubmenu;
		}
		case 'destroyed': {
			return null;
		}
		case 'filter':
		case 'submenu-activated':
		case 'submenu-entered':
		case 'submenu-left':
		case 'focused-submenu-trigger-pointed':
		case 'submenu-key-closed':
		case 'input-focused':
		case 'input-key-pressed':
		case 'opened':
		case 'closed':
		case 'hidden':
		case 'item-hidden':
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
		case 'focus-off-input':
		case 'input-focus-returned':
		case 'input-return-rendered':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return focus.openSubmenu;
		}
	}
}

export function brnMenuNewQuery<Item, Input>(event: BrnMenuEvent<Item, Input>): boolean {
	if (event.type !== 'filter') return false;
	const { type } = event.event;
	return type === 'input-edited' || type === 'composition-ended' || type === 'value-changed';
}

export function brnMenuShownSubmenus<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): readonly Item[] {
	const shown = focus.shownSubmenus;
	if (event.type === 'destroyed') return [];
	if (event.type === 'submenu-opened') return shown.includes(event.item) ? shown : [...shown, event.item];
	if (event.type !== 'submenu-hidden' && event.type !== 'item-unregistered') return shown;
	return shown.filter((item) => item !== event.item);
}
