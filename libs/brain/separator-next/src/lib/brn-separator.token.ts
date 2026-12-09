import { inject, InjectionToken, type ValueProvider } from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';

export type BrnSeparatorOrientation = BrnOrientation;

export interface BrnSeparatorConfig {
	readonly orientation: BrnSeparatorOrientation;
	readonly decorative: boolean;
}

const DEFAULT_CONFIG: BrnSeparatorConfig = {
	orientation: 'horizontal',
	decorative: false,
};

const BrnSeparatorConfigToken = new InjectionToken<BrnSeparatorConfig>('BrnSeparatorConfig');

export function provideBrnSeparatorConfig(config: Partial<BrnSeparatorConfig>): ValueProvider {
	return { provide: BrnSeparatorConfigToken, useValue: { ...DEFAULT_CONFIG, ...config } };
}

export function injectBrnSeparatorConfig(): BrnSeparatorConfig {
	return inject(BrnSeparatorConfigToken, { optional: true }) ?? DEFAULT_CONFIG;
}
