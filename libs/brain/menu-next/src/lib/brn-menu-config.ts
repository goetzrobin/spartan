import { type Provider, type Signal, computed } from '@angular/core';
import { type BrnConfigLayer, type BrnPointerReversal, brnLayeredConfig } from '@spartan-ng/brain/core';

export interface BrnMenuConfig {
	readonly closeOnPointerReversal: boolean;
}

export const BRN_MENU_DEFAULTS: BrnMenuConfig = { closeOnPointerReversal: false };

const menuConfig = brnLayeredConfig<BrnMenuConfig>('BrnMenuConfig', BRN_MENU_DEFAULTS);

export function provideBrnMenuConfig(config: Partial<BrnMenuConfig>): Provider {
	return menuConfig.provide(config);
}

export function provideBrnMenuConfigLayer(layer: () => BrnConfigLayer<BrnMenuConfig>): Provider {
	return menuConfig.provideLayer(layer);
}

export interface BrnMenuConfigInputs {
	closeOnPointerReversal(): boolean | undefined;
}

export interface BrnMenuSettings {
	readonly pointerReversal: Signal<BrnPointerReversal>;
}

export function injectBrnMenuSettings(inputs: BrnMenuConfigInputs): BrnMenuSettings {
	const config = menuConfig.inject();
	return {
		pointerReversal: computed(() =>
			(inputs.closeOnPointerReversal() ?? config.closeOnPointerReversal) ? 'closes' : 'ignored',
		),
	};
}
