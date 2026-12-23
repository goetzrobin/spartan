import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmAutocompleteConfig = Partial<BrnPopoverConfig>;

const HLM_AUTOCOMPLETE_DEFAULTS: HlmAutocompleteConfig = { align: 'start', sideOffset: 6 };

const autocompleteConfig = brnConfig<HlmAutocompleteConfig>('HlmAutocompleteConfig', HLM_AUTOCOMPLETE_DEFAULTS);

export function provideHlmAutocompleteConfig(config: HlmAutocompleteConfig): Provider {
	return autocompleteConfig.provide(config);
}

export function provideHlmAutocompleteConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(autocompleteConfig.injectLayer);
}
