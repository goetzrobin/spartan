import type { Provider } from '@angular/core';
import { type BrnComboboxConfig, provideBrnComboboxConfigLayer } from '@spartan-ng/brain/combobox-next';
import { type BrnConfigLayer, brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmComboboxConfig = Partial<BrnPopoverConfig & BrnComboboxConfig>;

const HLM_COMBOBOX_DEFAULTS: HlmComboboxConfig = { align: 'start', sideOffset: 6 };

const comboboxConfig = brnConfig<HlmComboboxConfig>('HlmComboboxConfig', HLM_COMBOBOX_DEFAULTS);

interface ConfigParts {
	readonly combobox: Partial<BrnComboboxConfig>;
	readonly popover: Partial<BrnPopoverConfig>;
}

function partsOf(config: HlmComboboxConfig): ConfigParts {
	const {
		autoHighlight,
		highlightItemOnHover,
		keepHighlight,
		loopFocus,
		skipDisabledItems,
		jumpKeys,
		openOnInputClick,
		hiddenInputFocusable,
		filter,
		isItemEqualToValue,
		...popover
	} = config;
	return {
		combobox: {
			...(autoHighlight === undefined ? {} : { autoHighlight }),
			...(highlightItemOnHover === undefined ? {} : { highlightItemOnHover }),
			...(keepHighlight === undefined ? {} : { keepHighlight }),
			...(loopFocus === undefined ? {} : { loopFocus }),
			...(skipDisabledItems === undefined ? {} : { skipDisabledItems }),
			...(jumpKeys === undefined ? {} : { jumpKeys }),
			...(openOnInputClick === undefined ? {} : { openOnInputClick }),
			...(hiddenInputFocusable === undefined ? {} : { hiddenInputFocusable }),
			filter,
			isItemEqualToValue,
		},
		popover,
	};
}

function popoverLayer(): BrnConfigLayer<BrnPopoverConfig> {
	const { set, defaults } = comboboxConfig.injectLayer();
	return { set: partsOf(set).popover, defaults: partsOf(defaults).popover };
}

function comboboxLayer(): BrnConfigLayer<BrnComboboxConfig> {
	const { set, defaults } = comboboxConfig.injectLayer();
	return { set: partsOf(set).combobox, defaults: partsOf(defaults).combobox };
}

export function provideHlmComboboxConfig(config: HlmComboboxConfig): Provider {
	return comboboxConfig.provide(config);
}

export function provideHlmComboboxConfigLayer(): Provider[] {
	return [provideBrnPopoverConfigLayer(popoverLayer), provideBrnComboboxConfigLayer(comboboxLayer)];
}
