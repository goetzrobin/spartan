import type { BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import { brnMenuPopupFocused } from './brn-menu-dom';
import type { BrnMenuStore } from './brn-menu-store';
import { brnMenuClosedByHighlight, brnMenuReturnReason } from './model/brn-menu-derived';

/**
 * Tells the menu a submenu is in what became of it: its trigger stays while it shows, and the focus comes back. For a
 * popup in a shadow root the popover cannot tell that the focus was in it, so a key that closes it returns the focus here.
 */
export function brnSubmenuAnnounced(submenu: BrnMenuStore, announcement: BrnPopoverAnnouncement): void {
	const parent = submenu.parent;
	switch (announcement.type) {
		case 'announce-opened':
		case 'announce-hidden': {
			if (parent?.filter) parent.send({ type: 'items-changed' });
			return;
		}
		case 'announce-closed': {
			const item = parent?.itemOpening(submenu) ?? null;
			if (item === null || !brnMenuPopupFocused(submenu.content())) return;
			if (brnMenuClosedByHighlight(announcement.reason)) parent?.send({ type: 'focused-submenu-closed', item });
			else if (
				brnMenuReturnReason(announcement.reason) === 'keyboard' &&
				submenu.content()?.getRootNode() instanceof ShadowRoot
			) {
				item.element.focus({ preventScroll: true });
			}
			return;
		}
		case 'announce-positioned': {
			return;
		}
	}
}
