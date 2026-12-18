import { type Signal, computed, inject } from '@angular/core';
import { BRN_POPOVER_ADAPTIVE_ORIGIN } from './brn-popover-positioning';
import type { BrnFloatMethod } from './positioning/brn-float';

export function injectBrnPopoverFloatMethod(viewport: () => object | null): Signal<BrnFloatMethod> {
	const adaptiveOrigin = inject(BRN_POPOVER_ADAPTIVE_ORIGIN, { optional: true, self: true }) === true;
	return computed(() => (adaptiveOrigin || viewport() !== null ? 'adaptive-origin' : 'transform'));
}
