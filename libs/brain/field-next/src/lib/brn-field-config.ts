import type { Provider } from '@angular/core';
import { brnConfig, type BrnMs, brnMs } from '@spartan-ng/brain/core';
import type { BrnFieldShowErrors, BrnFieldTrigger, BrnFieldValidationMode } from './model/brn-field-model';

export interface BrnFieldConfig {
	readonly validationMode: BrnFieldValidationMode | null;
	readonly showErrors: BrnFieldShowErrors | null;
	readonly showErrorsFactory: (() => BrnFieldShowErrors) | null;
	readonly validationDebounceTime: BrnMs;
}

export const BRN_FIELD_DEFAULTS: BrnFieldConfig = {
	validationMode: null,
	showErrors: null,
	showErrorsFactory: null,
	validationDebounceTime: brnMs(0),
};

type ConfiguredTrigger =
	{ readonly kind: 'host' } | { readonly kind: 'made'; readonly make: () => BrnFieldShowErrors } | BrnFieldTrigger;

interface FieldConfig {
	readonly trigger: ConfiguredTrigger;
	readonly debounce: BrnMs;
}

const fieldConfig = brnConfig<FieldConfig>('BrnFieldConfig', {
	trigger: { kind: 'host' },
	debounce: BRN_FIELD_DEFAULTS.validationDebounceTime,
});

function setTrigger(config: Partial<BrnFieldConfig>): Partial<FieldConfig> {
	if (config.showErrorsFactory) return { trigger: { kind: 'made', make: config.showErrorsFactory } };
	if (config.showErrors) return { trigger: { kind: 'rule', shows: config.showErrors } };
	if (config.validationMode) return { trigger: { kind: 'mode', mode: config.validationMode } };
	return {};
}

export function provideBrnFieldConfig(config: Partial<BrnFieldConfig>): Provider {
	const debounce = config.validationDebounceTime;
	return fieldConfig.provide({ ...setTrigger(config), ...(debounce === undefined ? {} : { debounce }) });
}

export interface BrnFieldSettings {
	readonly trigger: BrnFieldTrigger;
	readonly debounce: BrnMs;
}

function triggerOf(trigger: ConfiguredTrigger, mode: BrnFieldValidationMode): BrnFieldTrigger {
	switch (trigger.kind) {
		case 'host': {
			return { kind: 'mode', mode };
		}
		case 'made': {
			return { kind: 'rule', shows: trigger.make() };
		}
		case 'rule':
		case 'mode': {
			return trigger;
		}
	}
}

export function injectBrnFieldSettings(mode: BrnFieldValidationMode): BrnFieldSettings {
	const { trigger, debounce } = fieldConfig.inject();
	return { trigger: triggerOf(trigger, mode), debounce };
}
