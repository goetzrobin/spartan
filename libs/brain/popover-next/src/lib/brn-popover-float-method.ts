import { type Signal, computed, inject } from '@angular/core';
import { BRN_POPOVER_ADAPTIVE_ORIGIN } from './brn-popover-positioning';
import type { BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';
import { brnPopoverPlacedBy } from './model/brn-popover-placed-by';
import type { BrnFloatMethod } from './positioning/brn-float';

export interface BrnPopoverFloating {
	readonly method: Signal<BrnFloatMethod>;
	positioned(): void;
}

export function injectBrnPopoverFloating(
	parts: { viewport(): object | null },
	state: Signal<BrnPopoverState>,
	send: (event: Extract<BrnPopoverEvent, { type: 'positioned' }>) => void,
): BrnPopoverFloating {
	const adaptiveOrigin = inject(BRN_POPOVER_ADAPTIVE_ORIGIN, { optional: true, self: true }) === true;
	const anchored = (): BrnFloatMethod =>
		adaptiveOrigin || parts.viewport() !== null ? 'adaptive-origin' : 'transform';
	return {
		method: computed(() => {
			switch (brnPopoverPlacedBy(state())) {
				case 'behavior': {
					return 'owned';
				}
				case 'engine': {
					return anchored();
				}
			}
		}),
		positioned: () => {
			send({ type: 'positioned' });
		},
	};
}
