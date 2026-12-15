import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';

export interface BrnHoverCardConfig {
	readonly delay: number;
	readonly closeDelay: number;
}

export const BRN_HOVER_CARD_DEFAULTS: BrnHoverCardConfig = { delay: 600, closeDelay: 300 };

const hoverCardConfig = brnLayeredConfig<BrnHoverCardConfig>('BrnHoverCardConfig', BRN_HOVER_CARD_DEFAULTS);

export function provideBrnHoverCardConfig(config: Partial<BrnHoverCardConfig>): Provider {
	return hoverCardConfig.provide(config);
}

export function provideBrnHoverCardConfigLayer(layer: () => BrnConfigLayer<BrnHoverCardConfig>): Provider {
	return hoverCardConfig.provideLayer(layer);
}

export function injectBrnHoverCardConfig(): BrnHoverCardConfig {
	return hoverCardConfig.inject();
}
