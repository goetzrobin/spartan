import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import type { BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type { BrnMenuEvent } from './brn-menu-model';

/** A new highlight closes a submenu when another item gets it, or when the query filters its own item out. */
export function brnMenuClosedByHighlight(closed: BrnPopoverChangeReason): boolean {
	return closed === 'none' || closed === 'trigger-hover' || closed === 'sibling-open';
}

const RETURNS_FOCUS: readonly BrnPopoverChangeReason[] = [
	'escape-key',
	'list-navigation',
	'close-press',
	'close-watcher',
	'imperative-action',
	'trigger-press',
];

/** Whether the focus goes back to the trigger when a submenu closes: not when an item, a press or Tab takes it elsewhere. */
export function brnMenuReturnsFocus(closed: BrnPopoverChangeReason): boolean {
	return RETURNS_FOCUS.includes(closed);
}

/** The item whose submenu is open after an event. Of two, the one that opened last. */
export function brnMenuOpenSubmenu<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): Item | null {
	switch (event.type) {
		case 'submenu-opened': {
			return event.item;
		}
		case 'submenu-closed':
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
		case 'input-focus-asked':
		case 'input-focus-returned':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return focus.openSubmenu;
		}
	}
}

/** Whether an event is a new query. It highlights a match also while a submenu is open, which then closes. */
export function brnMenuNewQuery<Item, Input>(event: BrnMenuEvent<Item, Input>): boolean {
	if (event.type !== 'filter') return false;
	const { type } = event.event;
	return type === 'input-edited' || type === 'composition-ended' || type === 'value-changed';
}
