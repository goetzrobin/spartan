import { type Provider, type Signal, computed } from '@angular/core';
import { type BrnOrientation, brnConfig } from '@spartan-ng/brain/core';
import {
	BRN_TOGGLE_GROUP_LOOP_FOCUS,
	BRN_TOGGLE_GROUP_MULTIPLE,
	BRN_TOGGLE_GROUP_NULLABLE,
	type BrnToggleGroupSettings,
} from './model/brn-toggle-group-model';

export interface BrnToggleGroupConfig extends BrnToggleGroupSettings {
	readonly orientation: BrnOrientation;
	readonly loopFocus: boolean;
}

export const BRN_TOGGLE_GROUP_DEFAULTS: BrnToggleGroupConfig = {
	multiple: BRN_TOGGLE_GROUP_MULTIPLE,
	nullable: BRN_TOGGLE_GROUP_NULLABLE,
	orientation: 'horizontal',
	loopFocus: BRN_TOGGLE_GROUP_LOOP_FOCUS,
};

const toggleGroupConfig = brnConfig<BrnToggleGroupConfig>('BrnToggleGroupConfig', BRN_TOGGLE_GROUP_DEFAULTS);

export function provideBrnToggleGroupConfig(config: Partial<BrnToggleGroupConfig>): Provider {
	return toggleGroupConfig.provide(config);
}

export interface BrnToggleGroupInputs {
	multiple(): boolean | undefined;
	nullable(): boolean | undefined;
	orientation(): BrnOrientation | undefined;
	loopFocus(): boolean | undefined;
}

export interface BrnToggleGroupSettingSignals {
	readonly multiple: Signal<boolean>;
	readonly nullable: Signal<boolean>;
	readonly orientation: Signal<BrnOrientation>;
	readonly loopFocus: Signal<boolean>;
}

export function injectBrnToggleGroupSettings(inputs: BrnToggleGroupInputs): BrnToggleGroupSettingSignals {
	const config = toggleGroupConfig.inject();
	return {
		multiple: computed(() => inputs.multiple() ?? config.multiple),
		nullable: computed(() => inputs.nullable() ?? config.nullable),
		orientation: computed(() => inputs.orientation() ?? config.orientation),
		loopFocus: computed(() => inputs.loopFocus() ?? config.loopFocus),
	};
}
