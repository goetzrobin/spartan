import type { BrnMenuState } from '@spartan-ng/brain/menu-next';
import { type BrnPressedControl, brnPressedControlOn } from '@spartan-ng/brain/popover-next';
import type { BrnReleaseTarget } from './model/brn-context-menu-gesture';
import type { BrnTouchPoint } from './model/brn-long-press';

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

function pathUp(from: Element, area: Element): Element[] {
	const parent = from.parentElement;
	return from === area || parent === null ? [from] : [from, ...pathUp(parent, area)];
}

export function brnPressedIn(area: HTMLElement, target: EventTarget | null): BrnPressedControl {
	const start = target instanceof Element && area.contains(target) ? target : area;
	return brnPressedControlOn(pathUp(start, area));
}

export function brnAreaElementAt(document: Document, area: HTMLElement, point: BrnTouchPoint): Element {
	return document.elementsFromPoint(point.x, point.y).find((element) => area.contains(element)) ?? area;
}

export function brnActivateItem(item: HTMLElement, cause: MouseEvent): void {
	item.focus({ preventScroll: true });
	item.dispatchEvent(
		new PointerEvent('click', {
			bubbles: true,
			cancelable: true,
			composed: true,
			detail: 1,
			pointerType: 'mouse',
			clientX: cause.clientX,
			clientY: cause.clientY,
			screenX: cause.screenX,
			screenY: cause.screenY,
			altKey: cause.altKey,
			ctrlKey: cause.ctrlKey,
			metaKey: cause.metaKey,
			shiftKey: cause.shiftKey,
			view: cause.view,
		}),
	);
}
