import { InjectionToken, type ValueProvider, inject } from '@angular/core';

export type HlmPopoverConfig = {
	sideOffset: number;
};

const defaultConfig: HlmPopoverConfig = {
	sideOffset: 4,
};

const HlmPopoverConfigToken = new InjectionToken<HlmPopoverConfig>('HlmPopoverConfig');

export function provideHlmPopoverConfig(config: Partial<HlmPopoverConfig>): ValueProvider {
	return { provide: HlmPopoverConfigToken, useValue: { ...defaultConfig, ...config } };
}

export function injectHlmPopoverConfig(): HlmPopoverConfig {
	return inject(HlmPopoverConfigToken, { optional: true }) ?? defaultConfig;
}
