import { InjectionToken, type Injector } from '@angular/core';
import type { BrnAnchor } from './brn-popover-virtual-anchor';

export interface BrnPopoverAnchorSource {
	positioningAnchor(): BrnAnchor | null;
}

export const BRN_POPOVER_ANCHOR_SOURCE = new InjectionToken<BrnPopoverAnchorSource>('BrnPopoverAnchorSource');

export function brnSourcedAnchor(injector: Injector, given: BrnAnchor | null | undefined): BrnAnchor | null {
	return injector.get(BRN_POPOVER_ANCHOR_SOURCE, null, { self: true })?.positioningAnchor() ?? given ?? null;
}
