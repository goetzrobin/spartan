import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';
import type { BrnSelectItemsMounted } from './model/brn-select-model';

export interface BrnSelectConfig {
	readonly itemsMounted: BrnSelectItemsMounted;
	readonly hiddenInputFocusable: boolean;
	readonly modal: boolean;
}

export const BRN_SELECT_DEFAULTS: BrnSelectConfig = {
	itemsMounted: 'on-focus',
	hiddenInputFocusable: false,
	modal: true,
};

const selectConfig = brnLayeredConfig<BrnSelectConfig>('BrnSelectConfig', BRN_SELECT_DEFAULTS);

export function provideBrnSelectConfig(config: Partial<BrnSelectConfig>): Provider {
	return selectConfig.provide(config);
}

export function provideBrnSelectConfigLayer(layer: () => BrnConfigLayer<BrnSelectConfig>): Provider {
	return selectConfig.provideLayer(layer);
}

export function injectBrnSelectConfig(): BrnSelectConfig {
	return selectConfig.inject();
}
