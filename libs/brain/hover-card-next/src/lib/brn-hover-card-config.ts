import { InjectionToken, type Provider, inject } from '@angular/core';

export interface BrnHoverCardConfig {
	readonly delay: number;
	readonly closeDelay: number;
}

export const BRN_HOVER_CARD_DEFAULTS: BrnHoverCardConfig = { delay: 600, closeDelay: 300 };

const BRN_HOVER_CARD_CONFIG = new InjectionToken<BrnHoverCardConfig>('BrnHoverCardConfig', {
	providedIn: 'root',
	factory: () => BRN_HOVER_CARD_DEFAULTS,
});

export function provideBrnHoverCardConfig(config: Partial<BrnHoverCardConfig>): Provider {
	return {
		provide: BRN_HOVER_CARD_CONFIG,
		useFactory: () => ({
			...(inject(BRN_HOVER_CARD_CONFIG, { skipSelf: true, optional: true }) ?? BRN_HOVER_CARD_DEFAULTS),
			...config,
		}),
	};
}

export function injectBrnHoverCardConfig(): BrnHoverCardConfig {
	return inject(BRN_HOVER_CARD_CONFIG);
}
