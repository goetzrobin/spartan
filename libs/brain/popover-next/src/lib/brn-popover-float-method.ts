import { type Signal, computed, inject } from '@angular/core';
import type { BrnPopoverBehavior } from './brn-popover-behavior';
import { BRN_POPOVER_ADAPTIVE_ORIGIN } from './brn-popover-positioning';
import type { BrnFloatMethod } from './positioning/brn-float';

export interface BrnPopoverFloating {
	readonly method: Signal<BrnFloatMethod>;
	positioned(): BrnFloatMethod;
}

export function injectBrnPopoverFloating(
	viewport: () => object | null,
	behavior: Pick<BrnPopoverBehavior, 'ownsPlacement' | 'positioned'>,
): BrnPopoverFloating {
	const adaptiveOrigin = inject(BRN_POPOVER_ADAPTIVE_ORIGIN, { optional: true, self: true }) === true;
	const anchored = (): BrnFloatMethod => (adaptiveOrigin || viewport() !== null ? 'adaptive-origin' : 'transform');
	return {
		method: computed(() => (behavior.ownsPlacement() ? 'owned' : anchored())),
		positioned: () => {
			switch (behavior.positioned()) {
				case 'kept': {
					return 'owned';
				}
				case 'released': {
					return anchored();
				}
			}
		},
	};
}
