import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';
import {
	type BrnTooltipConfig,
	provideBrnTooltipConfig,
	provideBrnTooltipConfigLayer,
} from '@spartan-ng/brain/tooltip-next';

export type HlmTooltipConfig = Partial<BrnPopoverConfig & BrnTooltipConfig>;

const HLM_TOOLTIP_DEFAULTS: HlmTooltipConfig = { sideOffset: 4 };

const tooltipConfig = brnConfig<HlmTooltipConfig>('HlmTooltipConfig', HLM_TOOLTIP_DEFAULTS);

export function provideHlmTooltipConfig(config: HlmTooltipConfig): Provider {
	return [
		tooltipConfig.provide(config),
		provideBrnTooltipConfig({}),
		provideBrnTooltipConfigLayer(tooltipConfig.injectLayer),
	];
}

export function injectHlmTooltipConfig(): HlmTooltipConfig {
	return tooltipConfig.inject();
}

export function provideHlmTooltipConfigLayer(): Provider {
	return [
		provideBrnPopoverConfigLayer(tooltipConfig.injectLayer),
		provideBrnTooltipConfigLayer(tooltipConfig.injectLayer),
	];
}
