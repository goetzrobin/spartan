import type { BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import type { BrnMenuStore } from './brn-menu-store';
import { brnMenuClosedByHighlight } from './model/brn-menu-derived';

/**
 * Tells the menu a submenu is in what became of it. Its trigger stays while the submenu shows, and a submenu that
 * closes because the highlight moved on takes the focus with it unless the menu takes it back.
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
			const content = submenu.content();
			const holdsFocus = content?.contains(content.ownerDocument.activeElement) === true;
			if (item === null || !holdsFocus || !brnMenuClosedByHighlight(announcement.reason)) return;
			parent?.send({ type: 'submenu-left', item, reason: 'none' });
			return;
		}
		case 'announce-positioned': {
			return;
		}
	}
}
