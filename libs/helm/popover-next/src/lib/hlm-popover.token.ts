import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmPopoverConfig = Partial<BrnPopoverConfig>;

const HLM_POPOVER_DEFAULTS: HlmPopoverConfig = { sideOffset: 4 };

const popoverConfig = brnConfig<HlmPopoverConfig>('HlmPopoverConfig', HLM_POPOVER_DEFAULTS);

export function provideHlmPopoverConfig(config: HlmPopoverConfig): Provider {
	return popoverConfig.provide(config);
}

export function injectHlmPopoverConfig(): HlmPopoverConfig {
	return popoverConfig.inject();
}

export function provideHlmPopoverConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(popoverConfig.injectLayer);
}
