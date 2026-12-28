import type { Provider } from '@angular/core';
import { type BrnAutocompleteConfig, provideBrnAutocompleteConfigLayer } from '@spartan-ng/brain/autocomplete-next';
import { type BrnConfigLayer, brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmAutocompleteConfig = Partial<BrnPopoverConfig & BrnAutocompleteConfig>;

const HLM_AUTOCOMPLETE_DEFAULTS: HlmAutocompleteConfig = { align: 'start', sideOffset: 6 };

const autocompleteConfig = brnConfig<HlmAutocompleteConfig>('HlmAutocompleteConfig', HLM_AUTOCOMPLETE_DEFAULTS);

interface ConfigParts {
	readonly autocomplete: Partial<BrnAutocompleteConfig>;
	readonly popover: Partial<BrnPopoverConfig>;
}

function partsOf(config: HlmAutocompleteConfig): ConfigParts {
	const { announceEqualValue, skipDisabledItems, jumpKeys, ...popover } = config;
	return {
		autocomplete: {
			...(announceEqualValue === undefined ? {} : { announceEqualValue }),
			...(skipDisabledItems === undefined ? {} : { skipDisabledItems }),
			...(jumpKeys === undefined ? {} : { jumpKeys }),
		},
		popover,
	};
}

function popoverLayer(): BrnConfigLayer<BrnPopoverConfig> {
	const { set, defaults } = autocompleteConfig.injectLayer();
	return { set: partsOf(set).popover, defaults: partsOf(defaults).popover };
}

function autocompleteLayer(): BrnConfigLayer<BrnAutocompleteConfig> {
	const { set, defaults } = autocompleteConfig.injectLayer();
	return { set: partsOf(set).autocomplete, defaults: partsOf(defaults).autocomplete };
}

export function provideHlmAutocompleteConfig(config: HlmAutocompleteConfig): Provider {
	return autocompleteConfig.provide(config);
}

export function provideHlmAutocompleteConfigLayer(): Provider[] {
	return [provideBrnPopoverConfigLayer(popoverLayer), provideBrnAutocompleteConfigLayer(autocompleteLayer)];
}
