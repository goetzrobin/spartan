import { InjectionToken, type Provider, inject } from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';

export type BrnNavigationMenuOrientation = BrnOrientation;

export type BrnNavigationMenuLevel = 'root' | 'nested';

export type BrnNavigationMenuLandmark = 'own' | 'host-nav' | 'none';

export interface BrnNavigationMenuConfig {
	readonly orientation: BrnNavigationMenuOrientation;
	readonly delay: number;
	readonly closeDelay: number;
}

export const BRN_NAVIGATION_MENU_DEFAULTS: BrnNavigationMenuConfig = {
	orientation: 'horizontal',
	delay: 50,
	closeDelay: 50,
};

const BRN_NAVIGATION_MENU_CONFIG = new InjectionToken<BrnNavigationMenuConfig>('BrnNavigationMenuConfig', {
	providedIn: 'root',
	factory: () => BRN_NAVIGATION_MENU_DEFAULTS,
});

export function provideBrnNavigationMenuConfig(config: Partial<BrnNavigationMenuConfig>): Provider {
	return {
		provide: BRN_NAVIGATION_MENU_CONFIG,
		useFactory: () => ({
			...(inject(BRN_NAVIGATION_MENU_CONFIG, { skipSelf: true, optional: true }) ?? BRN_NAVIGATION_MENU_DEFAULTS),
			...config,
		}),
	};
}

export function injectBrnNavigationMenuConfig(): BrnNavigationMenuConfig {
	return inject(BRN_NAVIGATION_MENU_CONFIG);
}

export function brnNavigationMenuOrientation(value: unknown): BrnNavigationMenuOrientation {
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(`BrnNavigationMenu: orientation must be one of vertical, horizontal, got "${String(value)}".`);
}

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
