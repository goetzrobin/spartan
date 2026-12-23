import type { BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import { brnMenuPopupHolds } from './brn-menu-dom';
import type { BrnMenuStore } from './brn-menu-store';
import { brnMenuClosedByHighlight } from './model/brn-menu-derived';

/** Tells the menu a submenu is in what became of it: its trigger stays while it shows, and the focus comes back. */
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
			const holdsFocus = brnMenuPopupHolds(content, content?.ownerDocument.activeElement ?? null);
			if (item === null || !holdsFocus || !brnMenuClosedByHighlight(announcement.reason)) return;
			parent?.send({ type: 'submenu-left', item, reason: 'none' });
			return;
		}
		case 'announce-positioned': {
			return;
		}
	}
}
