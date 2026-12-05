import { Injectable, InjectionToken, type Provider, inject } from '@angular/core';

export interface BrnTooltipConfig {
	readonly delay: number;
	readonly closeDelay: number;
	readonly timeout: number;
}

export const BRN_TOOLTIP_DEFAULTS: BrnTooltipConfig = { delay: 600, closeDelay: 0, timeout: 0 };

const BRN_TOOLTIP_CONFIG = new InjectionToken<BrnTooltipConfig>('BrnTooltipConfig', {
	providedIn: 'root',
	factory: () => BRN_TOOLTIP_DEFAULTS,
});

export function provideBrnTooltipConfig(config: Partial<BrnTooltipConfig>): Provider {
	return {
		provide: BRN_TOOLTIP_CONFIG,
		useFactory: () => ({
			...(inject(BRN_TOOLTIP_CONFIG, { skipSelf: true, optional: true }) ?? BRN_TOOLTIP_DEFAULTS),
			timeout: 400,
			...config,
		}),
	};
}

export function injectBrnTooltipConfig(): BrnTooltipConfig {
	return inject(BRN_TOOLTIP_CONFIG);
}

@Injectable({ providedIn: 'root' })
export class BrnTooltipGroup {
	private readonly _tooltips = new Set<() => boolean>();
	private _closedAt = Number.NEGATIVE_INFINITY;

	add(isOpen: () => boolean): () => void {
		this._tooltips.add(isOpen);
		return () => {
			this._tooltips.delete(isOpen);
		};
	}

	closed(): void {
		this._closedAt = performance.now();
	}

	warm(timeout: number): boolean {
		if (timeout <= 0) return false;
		return performance.now() - this._closedAt < timeout || [...this._tooltips].some((isOpen) => isOpen());
	}
}
