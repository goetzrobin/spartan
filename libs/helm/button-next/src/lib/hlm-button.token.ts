import { InjectionToken, type ValueProvider, inject } from '@angular/core';
import type { ButtonVariants } from './hlm-button';

export interface HlmButtonConfig {
	variant: ButtonVariants['variant'];
	size: ButtonVariants['size'];
}

const defaultConfig: HlmButtonConfig = {
	variant: 'default',
	size: 'default',
};

const HlmButtonConfigToken = new InjectionToken<HlmButtonConfig>('HlmButtonConfig');

export function provideHlmButtonConfig(config: Partial<HlmButtonConfig>): ValueProvider {
	return { provide: HlmButtonConfigToken, useValue: { ...defaultConfig, ...config } };
}

export function injectHlmButtonConfig(): HlmButtonConfig {
	return inject(HlmButtonConfigToken, { optional: true }) ?? defaultConfig;
}
