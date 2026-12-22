import type { BrnPopoverBehavior } from '@spartan-ng/brain/popover-next';
import type { BrnNavigationMenuOrientation } from './brn-navigation-menu-config';
import type { BrnNavigationMenuDirection } from './brn-navigation-menu-refs';

export type BrnNavigationMenuLevel = 'root' | 'nested';

export type BrnNavigationMenuLandmark = 'own' | 'host-nav' | 'none';

export function brnNavigationMenuFollows(a: Element, b: Element): boolean {
	return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnNavigationMenuLandmark(
	level: BrnNavigationMenuLevel,
	element: HTMLElement,
): BrnNavigationMenuLandmark {
	if (level === 'nested') return 'none';
	return element.localName === 'nav' ? 'host-nav' : 'own';
}

export function brnNavigationMenuDismissal(
	floats: () => boolean,
): Pick<BrnPopoverBehavior, 'closeOnEscape' | 'closeOnOutsidePress' | 'closeOnFocusOut'> {
	return { closeOnEscape: floats, closeOnOutsidePress: floats, closeOnFocusOut: floats };
}

export function brnNavigationMenuTowards(
	element: HTMLElement,
	orientation: BrnNavigationMenuOrientation,
	forward: boolean,
): BrnNavigationMenuDirection {
	if (orientation === 'vertical') return forward ? 'down' : 'up';
	const rtl = getComputedStyle(element).direction === 'rtl';
	return forward === rtl ? 'left' : 'right';
}
