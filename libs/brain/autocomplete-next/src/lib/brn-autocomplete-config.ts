import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';

export interface BrnAutocompleteConfig {
	readonly announceEqualValue: boolean;
	readonly skipDisabledItems: boolean;
	readonly jumpKeys: boolean;
}

export const BRN_AUTOCOMPLETE_DEFAULTS: BrnAutocompleteConfig = {
	announceEqualValue: true,
	skipDisabledItems: false,
	jumpKeys: false,
};

const autocompleteConfig = brnLayeredConfig<BrnAutocompleteConfig>('BrnAutocompleteConfig', BRN_AUTOCOMPLETE_DEFAULTS);

export function provideBrnAutocompleteConfig(config: Partial<BrnAutocompleteConfig>): Provider {
	return autocompleteConfig.provide(config);
}

export function provideBrnAutocompleteConfigLayer(layer: () => BrnConfigLayer<BrnAutocompleteConfig>): Provider {
	return autocompleteConfig.provideLayer(layer);
}

export function injectBrnAutocompleteConfig(): BrnAutocompleteConfig {
	return autocompleteConfig.inject();
}
