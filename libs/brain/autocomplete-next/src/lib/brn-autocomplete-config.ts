import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';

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

const autocompleteConfig = brnConfig<BrnAutocompleteConfig>('BrnAutocompleteConfig', BRN_AUTOCOMPLETE_DEFAULTS);

export function provideBrnAutocompleteConfig(config: Partial<BrnAutocompleteConfig>): Provider {
	return autocompleteConfig.provide(config);
}

export function injectBrnAutocompleteConfig(): BrnAutocompleteConfig {
	return autocompleteConfig.inject();
}
