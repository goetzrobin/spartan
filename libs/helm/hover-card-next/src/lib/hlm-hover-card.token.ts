import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnHoverCardConfig, provideBrnHoverCardConfigLayer } from '@spartan-ng/brain/hover-card-next';
import { type BrnPopoverConfig, provideBrnPopoverConfigLayer } from '@spartan-ng/brain/popover-next';

export type HlmHoverCardConfig = Partial<BrnPopoverConfig & BrnHoverCardConfig>;

const HLM_HOVER_CARD_DEFAULTS: HlmHoverCardConfig = { sideOffset: 4, alignOffset: 4 };

const hoverCardConfig = brnConfig<HlmHoverCardConfig>('HlmHoverCardConfig', HLM_HOVER_CARD_DEFAULTS);

export function provideHlmHoverCardConfig(config: HlmHoverCardConfig): Provider {
	return hoverCardConfig.provide(config);
}

export function provideHlmHoverCardConfigLayer(): Provider {
	return provideBrnPopoverConfigLayer(hoverCardConfig.injectLayer);
}

export function provideHlmHoverCardTriggerConfigLayer(): Provider {
	return provideBrnHoverCardConfigLayer(hoverCardConfig.injectLayer);
}
