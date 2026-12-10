import type { BrnMenuState } from '@spartan-ng/brain/menu-next';
import type { BrnReleaseTarget } from './model/brn-context-menu-gesture';

export interface BrnRelease {
	readonly over: BrnReleaseTarget;
	readonly item: HTMLElement | null;
}

export interface BrnReleaseCause {
	readonly item: HTMLElement | null;
	readonly cause: MouseEvent;
}

export const BRN_RELEASE_OUTSIDE: BrnRelease = { over: 'outside', item: null };

export function brnReleaseIn(menu: BrnMenuState, node: Node): BrnRelease | null {
	const item = menu.itemAt(node);
	if (item !== null) {
		return item.submenu() === null ? { over: 'item', item: item.element } : { over: 'submenu-trigger', item: null };
	}
	if (menu.content()?.contains(node) === true) return { over: 'menu', item: null };
	for (const entry of menu.items()) {
		const submenu = entry.submenu()?.state;
		const found = submenu?.popover.mounted() ? brnReleaseIn(submenu, node) : null;
		if (found !== null) return found;
	}
	return null;
}

export function brnPlatformOf(navigator: Navigator | undefined): string {
	const hints = (navigator as { readonly userAgentData?: { readonly platform: string } } | undefined)?.userAgentData;
	return hints?.platform ?? navigator?.platform ?? '';
}
