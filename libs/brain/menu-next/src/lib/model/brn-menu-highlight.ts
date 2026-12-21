import type { BrnHighlightReason } from '@spartan-ng/brain/core/pure';
import type { BrnMenuEvent, BrnMenuFocusRequest } from './brn-menu-model';

/**
 * Why an event changed the highlighted item, as Base UI's `onItemHighlighted` names it. A focus or a
 * blur takes the reason of the request it answers: a key that asked an item to focus reports
 * 'keyboard' when the item's focus, queued inside the key's send, moves the highlight, and a pointer
 * that left an item and asked the popup to focus reports 'pointer' when the item's blur clears it.
 */
export function brnMenuHighlightReason<Item>(
	focusing: BrnMenuFocusRequest<Item> | null,
	event: BrnMenuEvent<Item>,
): BrnHighlightReason {
	switch (event.type) {
		case 'key-moved':
		case 'typed': {
			return 'keyboard';
		}
		case 'pointer-left-item':
		case 'trigger-pointer-left':
		case 'pointer-entered':
		case 'pointer-moved':
		case 'popup-pointer-moved':
		case 'popup-pointer-left':
		case 'submenu-pointer-entered':
		case 'rest-elapsed':
		case 'idle-elapsed': {
			return 'pointer';
		}
		case 'item-focused': {
			return focusing !== null && focusing.item === event.item ? focusing.reason : 'none';
		}
		case 'item-blurred': {
			return focusing !== null && focusing.item === null ? focusing.reason : 'none';
		}
		case 'item-registered':
		case 'item-unregistered':
		case 'opening':
		case 'popup-mounted':
		case 'rendered':
		case 'popup-unmounted':
		case 'closed':
		case 'destroyed': {
			return 'none';
		}
	}
}
