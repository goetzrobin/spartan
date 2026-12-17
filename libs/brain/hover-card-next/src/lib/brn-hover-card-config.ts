import { type Provider, type Signal, computed } from '@angular/core';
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

export interface BrnHoverCardInputs {
	delay(): number | undefined;
	closeDelay(): number | undefined;
}

export interface BrnHoverCardSettings {
	readonly delay: Signal<number>;
	readonly closeDelay: Signal<number>;
}

export function injectBrnHoverCardSettings(inputs: BrnHoverCardInputs): BrnHoverCardSettings {
	const config = injectBrnHoverCardConfig();
	return {
		delay: computed(() => inputs.delay() ?? config.delay),
		closeDelay: computed(() => inputs.closeDelay() ?? config.closeDelay),
	};
}
