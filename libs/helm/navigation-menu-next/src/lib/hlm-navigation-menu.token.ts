import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import {
	type BrnNavigationMenuConfig,
	provideBrnNavigationMenuConfigLayer,
} from '@spartan-ng/brain/navigation-menu-next';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmNavigationMenuConfig = Partial<BrnPopoverConfig & BrnNavigationMenuConfig>;

const HLM_NAVIGATION_MENU_DEFAULTS: HlmNavigationMenuConfig = { sideOffset: 6, align: 'start' };

const navigationMenuConfig = brnConfig<HlmNavigationMenuConfig>(
	'HlmNavigationMenuConfig',
	HLM_NAVIGATION_MENU_DEFAULTS,
);

export function provideHlmNavigationMenuConfig(config: HlmNavigationMenuConfig): Provider {
	return navigationMenuConfig.provide(config);
}

export function provideHlmNavigationMenuConfigLayer(): Provider {
	return [
		provideBrnPopoverConfigLayer(navigationMenuConfig.injectLayer),
		provideBrnNavigationMenuConfigLayer(navigationMenuConfig.injectLayer),
	];
}
