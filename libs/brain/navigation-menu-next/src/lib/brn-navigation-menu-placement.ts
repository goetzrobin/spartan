import type { BrnPopoverBehavior } from '@spartan-ng/brain/popover-next';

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
