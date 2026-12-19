import { type Signal, computed, inject } from '@angular/core';
import type { BrnPopoverBehavior } from './brn-popover-behavior';
import { BRN_POPOVER_ADAPTIVE_ORIGIN } from './brn-popover-positioning';
import type { BrnFloatMethod } from './positioning/brn-float';

export interface BrnPopoverFloating {
	readonly method: Signal<BrnFloatMethod>;
	positioned(): void;
}

export function injectBrnPopoverFloating(
	viewport: () => object | null,
	behavior: Pick<BrnPopoverBehavior, 'ownsPlacement' | 'positioned'>,
): BrnPopoverFloating {
	const adaptiveOrigin = inject(BRN_POPOVER_ADAPTIVE_ORIGIN, { optional: true, self: true }) === true;
	return {
		method: computed(() => {
			if (behavior.ownsPlacement()) return 'owned';
			return adaptiveOrigin || viewport() !== null ? 'adaptive-origin' : 'transform';
		}),
		positioned: () => {
			behavior.positioned();
		},
	};
}
