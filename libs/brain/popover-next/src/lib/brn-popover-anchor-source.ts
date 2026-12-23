import { InjectionToken, type Injector } from '@angular/core';
import type { BrnPopoverRegistry } from './brn-popover-registry';
import type { BrnPopoverRunnerHost } from './brn-popover-runner-host';
import type { BrnAnchor } from './brn-popover-virtual-anchor';

export interface BrnPopoverAnchorSource {
	positioningAnchor(): BrnAnchor | null;
}

export const BRN_POPOVER_ANCHOR_SOURCE = new InjectionToken<BrnPopoverAnchorSource>('BrnPopoverAnchorSource');

function withAnchorElement(
	triggers: readonly HTMLElement[],
	anchor: BrnAnchor | null | undefined,
): readonly HTMLElement[] {
	return anchor instanceof HTMLElement ? [...triggers, anchor] : triggers;
}

export function brnInsideElements(
	parts: Pick<BrnPopoverRegistry, 'insides' | 'triggerElements'>,
	anchor: () => BrnAnchor | null | undefined,
): Pick<BrnPopoverRunnerHost, 'insideElements' | 'pressOnlyElements'> {
	return {
		insideElements: () => parts.insides.with(withAnchorElement(parts.triggerElements(), anchor())),
		pressOnlyElements: () => parts.insides.pressOnly(),
	};
}

export function brnSourcedAnchor(injector: Injector, given: BrnAnchor | null | undefined): BrnAnchor | null {
	return injector.get(BRN_POPOVER_ANCHOR_SOURCE, null, { self: true })?.positioningAnchor() ?? given ?? null;
}
