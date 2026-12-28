import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';
import type { BrnSelectItemEquality } from '@spartan-ng/brain/select-next';
import type { BrnComboboxFilter } from './brn-combobox-matching';

export interface BrnComboboxConfig {
	readonly autoHighlight: boolean | 'always';
	readonly highlightItemOnHover: boolean;
	readonly keepHighlight: boolean;
	readonly loopFocus: boolean;
	readonly skipDisabledItems: boolean;
	readonly jumpKeys: boolean;
	readonly openOnInputClick: boolean;
	readonly hiddenInputFocusable: boolean;
	readonly filter: BrnComboboxFilter | null | undefined;
	readonly isItemEqualToValue: BrnSelectItemEquality | undefined;
}

export const BRN_COMBOBOX_DEFAULTS: BrnComboboxConfig = {
	autoHighlight: false,
	highlightItemOnHover: true,
	keepHighlight: false,
	loopFocus: true,
	skipDisabledItems: false,
	jumpKeys: false,
	openOnInputClick: true,
	hiddenInputFocusable: false,
	filter: undefined,
	isItemEqualToValue: undefined,
};

const comboboxConfig = brnLayeredConfig<BrnComboboxConfig>('BrnComboboxConfig', BRN_COMBOBOX_DEFAULTS);

export function provideBrnComboboxConfig(config: Partial<BrnComboboxConfig>): Provider {
	return comboboxConfig.provide(config);
}

export function provideBrnComboboxConfigLayer(layer: () => BrnConfigLayer<BrnComboboxConfig>): Provider {
	return comboboxConfig.provideLayer(layer);
}

export function injectBrnComboboxConfig(): BrnComboboxConfig {
	return comboboxConfig.inject();
}
