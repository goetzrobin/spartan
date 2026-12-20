import { InjectionToken, type Provider, inject } from '@angular/core';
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

const HLM_TOOLTIP_PROVIDER_DEFAULTS = new InjectionToken<HlmTooltipConfig>('HlmTooltipProviderDefaults');

export function provideHlmTooltipProviderDefaults(): Provider {
	return { provide: HLM_TOOLTIP_PROVIDER_DEFAULTS, useValue: { delay: 0 } };
}

export function provideHlmTooltipTriggerConfigLayer(): Provider {
	return provideBrnTooltipConfigLayer(() => {
		const layer = tooltipConfig.injectLayer();
		const provided = inject(HLM_TOOLTIP_PROVIDER_DEFAULTS, { optional: true });
		return provided === null ? layer : { set: layer.set, defaults: { ...layer.defaults, ...provided } };
	});
}

export function provideHlmTooltipConfigLayer(): Provider {
	return [provideBrnPopoverConfigLayer(tooltipConfig.injectLayer), provideHlmTooltipTriggerConfigLayer()];
}
