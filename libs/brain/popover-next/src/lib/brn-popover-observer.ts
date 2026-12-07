import { InjectionToken, type Provider, inject } from '@angular/core';
import type {
	BrnPopoverChange,
	BrnPopoverEvent,
	BrnPopoverRefusal,
	BrnPopoverState,
	BrnPopoverStep,
} from './model/brn-popover-model';

export type BrnPopoverOutcome =
	| { readonly kind: 'no-request' }
	| { readonly kind: 'granted'; readonly change: BrnPopoverChange }
	| { readonly kind: 'refused'; readonly requested: BrnPopoverChange; readonly fallback: BrnPopoverRefusal['kind'] };

export interface BrnPopoverTransition {
	readonly popover: HTMLElement;
	readonly event: BrnPopoverEvent['type'];
	readonly from: BrnPopoverState['kind'];
	readonly to: BrnPopoverState['kind'];
	readonly outcome: BrnPopoverOutcome;
}

export type BrnPopoverObserver = (transition: BrnPopoverTransition) => void;

const BRN_POPOVER_OBSERVER = new InjectionToken<BrnPopoverObserver | null>('BrnPopoverObserver', {
	factory: () => null,
});

export function provideBrnPopoverObserver(observer: () => BrnPopoverObserver | null): Provider {
	return { provide: BRN_POPOVER_OBSERVER, useFactory: observer };
}

export function injectBrnPopoverObserver(): BrnPopoverObserver | null {
	return inject(BRN_POPOVER_OBSERVER);
}

export function brnPopoverTransition(
	popover: HTMLElement,
	event: BrnPopoverEvent,
	before: BrnPopoverState,
	proposed: BrnPopoverStep,
	taken: Pick<BrnPopoverStep, 'state' | 'request'> | null,
): BrnPopoverTransition {
	return {
		popover,
		event: event.type,
		from: before.kind,
		to: taken === null ? before.kind : taken.state.kind,
		outcome: brnPopoverOutcome(proposed, taken),
	};
}

function brnPopoverOutcome(proposed: BrnPopoverStep, taken: Pick<BrnPopoverStep, 'request'> | null): BrnPopoverOutcome {
	if (proposed.request === null) return { kind: 'no-request' };
	if (taken !== null && taken.request !== null) return { kind: 'granted', change: taken.request };
	return { kind: 'refused', requested: proposed.request, fallback: proposed.refused.kind };
}
