import type { BrnHighlightReason } from '@spartan-ng/brain/core/pure';
import type { BrnMenuFilterEvent, BrnMenuFocusRequest } from './brn-menu-focus-state';
import type { BrnMenuEvent } from './brn-menu-model';

function brnMenuFilterHighlightReason<Item>(event: BrnMenuFilterEvent<Item>): BrnHighlightReason {
	switch (event.type) {
		case 'move-requested': {
			return 'keyboard';
		}
		case 'item-hovered':
		case 'items-left': {
			return 'pointer';
		}
		case 'highlight-requested': {
			return event.reason;
		}
		case 'item-registered':
		case 'item-changed':
		case 'items-ordered':
		case 'items-input-changed':
		case 'group-registered':
		case 'group-removed':
		case 'matching-input-changed':
		case 'value-changed':
		case 'change-accepted':
		case 'input-edited':
		case 'composition-ended':
		case 'input-blurred':
		case 'input-pressed':
		case 'input-hovered':
		case 'list-pointed':
		case 'clear-pressed': {
			return 'none';
		}
	}
}

/**
 * Why an event changed the highlighted item, as Base UI's `onItemHighlighted` names it. A focus or a
 * blur takes the reason of the request it answers: a key that asked an item to focus reports
 * 'keyboard' when the item's focus, queued inside the key's send, moves the highlight, and a pointer
 * that left an item and asked the popup to focus reports 'pointer' when the item's blur clears it.
 */
export function brnMenuHighlightReason<Item, Input>(
	focusing: BrnMenuFocusRequest<Item> | null,
	event: BrnMenuEvent<Item, Input>,
): BrnHighlightReason {
	switch (event.type) {
		case 'key-moved':
		case 'submenu-key-closed':
		case 'input-key-pressed':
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
		case 'filter': {
			return brnMenuFilterHighlightReason(event.event);
		}
		case 'submenu-activated':
		case 'submenu-left': {
			return event.reason;
		}
		case 'submenu-entered':
		case 'submenu-opened':
		case 'submenu-hidden':
		case 'submenu-closed':
		case 'focused-submenu-trigger-pointed':
		case 'item-registered':
		case 'item-unregistered':
		case 'opening':
		case 'popup-mounted':
		case 'rendered':
		case 'popup-unmounted':
		case 'opened':
		case 'hidden':
		case 'input-rendered':
		case 'input-removed':
		case 'focus-off-input':
		case 'input-focus-returned':
		case 'input-return-rendered':
		case 'input-focused':
		case 'item-hidden':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled':
		case 'closed':
		case 'destroyed': {
			return 'none';
		}
	}
}
