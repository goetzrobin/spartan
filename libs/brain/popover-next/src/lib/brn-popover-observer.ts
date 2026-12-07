import { InjectionToken, type Provider, inject } from '@angular/core';
import type { BrnPopoverChange, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './model/brn-popover-model';

export interface BrnPopoverTransition {
	readonly popover: HTMLElement;
	readonly event: BrnPopoverEvent['type'];
	readonly from: BrnPopoverState['kind'];
	readonly to: BrnPopoverState['kind'];
	readonly requested: BrnPopoverChange | null;
	readonly change: BrnPopoverChange | null;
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
	proposed: Pick<BrnPopoverStep, 'request'>,
	taken: Pick<BrnPopoverStep, 'state' | 'request'> | null,
): BrnPopoverTransition {
	return {
		popover,
		event: event.type,
		from: before.kind,
		to: taken === null ? before.kind : taken.state.kind,
		requested: proposed.request,
		change: taken === null ? null : taken.request,
	};
}
