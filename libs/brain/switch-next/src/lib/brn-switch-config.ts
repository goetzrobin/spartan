import { type Provider, type Signal, computed } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { BRN_SWITCH_TOGGLE_ON_ENTER } from './model/brn-switch-model';

export interface BrnSwitchConfig {
	readonly toggleOnEnter: boolean;
}

export const BRN_SWITCH_DEFAULTS: BrnSwitchConfig = { toggleOnEnter: BRN_SWITCH_TOGGLE_ON_ENTER };

const switchConfig = brnConfig<BrnSwitchConfig>('BrnSwitchConfig', BRN_SWITCH_DEFAULTS);

export function provideBrnSwitchConfig(config: Partial<BrnSwitchConfig>): Provider {
	return switchConfig.provide(config);
}

export function injectBrnSwitchConfig(): BrnSwitchConfig {
	return switchConfig.inject();
}

export interface BrnSwitchConfigInputs {
	toggleOnEnter(): boolean | undefined;
}

export interface BrnSwitchSettings {
	readonly toggleOnEnter: Signal<boolean>;
}

export function injectBrnSwitchSettings(inputs: BrnSwitchConfigInputs): BrnSwitchSettings {
	const config = injectBrnSwitchConfig();
	return { toggleOnEnter: computed(() => inputs.toggleOnEnter() ?? config.toggleOnEnter) };
}
