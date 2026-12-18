import { computed, type Provider, type Signal } from '@angular/core';
import { brnConfig, type BrnOrientation } from '@spartan-ng/brain/core';

export type BrnSeparatorOrientation = BrnOrientation;

export interface BrnSeparatorConfig {
	readonly orientation: BrnSeparatorOrientation;
	readonly decorative: boolean;
}

export const BRN_SEPARATOR_DEFAULTS: BrnSeparatorConfig = { orientation: 'horizontal', decorative: false };

const separatorConfig = brnConfig<BrnSeparatorConfig>('BrnSeparatorConfig', BRN_SEPARATOR_DEFAULTS);

export function provideBrnSeparatorConfig(config: Partial<BrnSeparatorConfig>): Provider {
	return separatorConfig.provide(config);
}

export interface BrnSeparatorInputs {
	orientation(): BrnSeparatorOrientation | undefined;
	decorative(): boolean | undefined;
}

export interface BrnSeparatorSettings {
	readonly orientation: Signal<BrnSeparatorOrientation>;
	readonly decorative: Signal<boolean>;
}

export function injectBrnSeparatorSettings(inputs: BrnSeparatorInputs): BrnSeparatorSettings {
	const config = separatorConfig.inject();
	return {
		orientation: computed(() => inputs.orientation() ?? config.orientation),
		decorative: computed(() => inputs.decorative() ?? config.decorative),
	};
}
