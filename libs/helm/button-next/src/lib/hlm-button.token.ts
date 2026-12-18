import { computed, type Provider, type Signal } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import type { ButtonVariants } from './hlm-button';

export interface HlmButtonConfig {
	readonly variant: ButtonVariants['variant'];
	readonly size: ButtonVariants['size'];
}

const HLM_BUTTON_DEFAULTS: HlmButtonConfig = { variant: 'default', size: 'default' };

const buttonConfig = brnConfig<HlmButtonConfig>('HlmButtonConfig', HLM_BUTTON_DEFAULTS);

export function provideHlmButtonConfig(config: Partial<HlmButtonConfig>): Provider {
	return buttonConfig.provide(config);
}

export function injectHlmButtonConfig(): HlmButtonConfig {
	return buttonConfig.inject();
}

export interface HlmButtonInputs {
	variant(): ButtonVariants['variant'];
	size(): ButtonVariants['size'];
}

export interface HlmButtonSettings {
	readonly variant: Signal<ButtonVariants['variant']>;
	readonly size: Signal<ButtonVariants['size']>;
}

export function injectHlmButtonSettings(inputs: HlmButtonInputs): HlmButtonSettings {
	const config = injectHlmButtonConfig();
	return {
		variant: computed(() => {
			const variant = inputs.variant();
			return variant === undefined ? config.variant : variant;
		}),
		size: computed(() => {
			const size = inputs.size();
			return size === undefined ? config.size : size;
		}),
	};
}
