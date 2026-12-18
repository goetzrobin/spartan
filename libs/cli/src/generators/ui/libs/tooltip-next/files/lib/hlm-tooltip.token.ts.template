import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';
import {
	type BrnTooltipConfig,
	provideBrnTooltipConfigLayer,
	provideBrnTooltipGroup,
} from '@spartan-ng/brain/tooltip-next';

export type HlmTooltipConfig = Partial<BrnPopoverConfig & BrnTooltipConfig>;

const HLM_TOOLTIP_DEFAULTS: HlmTooltipConfig = { sideOffset: 4 };

const tooltipConfig = brnConfig<HlmTooltipConfig>('HlmTooltipConfig', HLM_TOOLTIP_DEFAULTS);

export function provideHlmTooltipConfig(config: HlmTooltipConfig): Provider {
	return [tooltipConfig.provide(config), provideBrnTooltipGroup(tooltipConfig.injectLayer)];
}

export function provideHlmTooltipTriggerConfigLayer(): Provider {
	return provideBrnTooltipConfigLayer(tooltipConfig.injectLayer);
}

export function provideHlmTooltipConfigLayer(): Provider {
	return [provideBrnPopoverConfigLayer(tooltipConfig.injectLayer), provideHlmTooltipTriggerConfigLayer()];
}
