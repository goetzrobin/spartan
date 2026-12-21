import type { BrnHighlightReason } from '@spartan-ng/brain/core/pure';
import type { BrnMenuEvent } from './brn-menu-model';

/** Why the highlighted item changed, as Base UI's `onItemHighlighted` names it. */
export function brnMenuHighlightReason<Item>(event: BrnMenuEvent<Item>): BrnHighlightReason {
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
			return event.by === 'pointer' ? 'pointer' : 'none';
		}
		case 'item-registered':
		case 'item-unregistered':
		case 'opening':
		case 'popup-mounted':
		case 'rendered':
		case 'item-blurred':
		case 'popup-unmounted':
		case 'closed':
		case 'destroyed': {
			return 'none';
		}
	}
}
