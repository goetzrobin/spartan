import type { BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import { brnMenuPopupFocused } from './brn-menu-dom';
import type { BrnMenuStore } from './brn-menu-store';
import { brnMenuClosedByHighlight, brnMenuReturnsFocus } from './model/brn-menu-open-submenu';

function branchFocused(menu: BrnMenuStore): boolean {
	return (
		brnMenuPopupFocused(menu.content()) ||
		menu.items().some((item) => {
			const submenu = item.submenu();
			return submenu !== null && branchFocused(submenu);
		})
	);
}

export function brnSubmenuAnnounced(submenu: BrnMenuStore, announcement: BrnPopoverAnnouncement): void {
	const parent = submenu.parent;
	const item = parent?.itemOpening(submenu) ?? null;
	if (parent === null || item === null) return;
	switch (announcement.type) {
		case 'announce-opened': {
			parent.send({ type: 'submenu-opened', item });
			if (parent.filter !== null) parent.send({ type: 'items-changed' });
			return;
		}
		case 'announce-hidden': {
			if (parent.filter !== null) parent.send({ type: 'items-changed' });
			return;
		}
		case 'announce-closed': {
			const by = announcement.reason;
			const focused = branchFocused(submenu);
			parent.send({ type: 'submenu-closed', item, by, focus: focused ? 'inside' : 'outside' });
			const returns = brnMenuReturnsFocus(by) || (parent.filter === null && brnMenuClosedByHighlight(by));
			const inShadow = submenu.content()?.getRootNode() instanceof ShadowRoot;
			if (focused && returns && inShadow) item.element.focus({ preventScroll: true });
			return;
		}
		case 'announce-positioned': {
			return;
		}
	}
}
