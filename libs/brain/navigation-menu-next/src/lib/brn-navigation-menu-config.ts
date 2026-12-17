import { type Provider, type Signal, computed } from '@angular/core';
import { type BrnConfigLayer, type BrnOrientation, brnLayeredConfig } from '@spartan-ng/brain/core';

export type BrnNavigationMenuOrientation = BrnOrientation;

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

const navigationMenuConfig = brnLayeredConfig<BrnNavigationMenuConfig>(
	'BrnNavigationMenuConfig',
	BRN_NAVIGATION_MENU_DEFAULTS,
);

export function provideBrnNavigationMenuConfig(config: Partial<BrnNavigationMenuConfig>): Provider {
	return navigationMenuConfig.provide(config);
}

export function provideBrnNavigationMenuConfigLayer(layer: () => BrnConfigLayer<BrnNavigationMenuConfig>): Provider {
	return navigationMenuConfig.provideLayer(layer);
}

export interface BrnNavigationMenuInputs {
	orientation(): BrnNavigationMenuOrientation | undefined;
	delay(): number | undefined;
	closeDelay(): number | undefined;
}

export interface BrnNavigationMenuSettings {
	readonly orientation: Signal<BrnNavigationMenuOrientation>;
	readonly delay: Signal<number>;
	readonly closeDelay: Signal<number>;
}

export function injectBrnNavigationMenuSettings(inputs: BrnNavigationMenuInputs): BrnNavigationMenuSettings {
	const config = navigationMenuConfig.inject();
	return {
		orientation: computed(() => inputs.orientation() ?? config.orientation),
		delay: computed(() => inputs.delay() ?? config.delay),
		closeDelay: computed(() => inputs.closeDelay() ?? config.closeDelay),
	};
}

export function brnNavigationMenuOrientation(value: unknown): BrnNavigationMenuOrientation | undefined {
	if (value === undefined || value === null) return undefined;
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(
		`BrnNavigationMenu: orientation must be one of vertical, horizontal, got "${String(value)}". ` +
			'The navigation menu moves focus along one of these axes. ' +
			'Fix: set `orientation` to `vertical` or `horizontal`.',
	);
}
