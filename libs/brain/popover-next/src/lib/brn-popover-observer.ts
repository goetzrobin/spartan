import { ErrorHandler, InjectionToken, type Provider, inject } from '@angular/core';
import type { BrnPopoverDecision } from './model/brn-popover-decision';
import type { BrnPopoverChange, BrnPopoverEvent, BrnPopoverRefusal, BrnPopoverState } from './model/brn-popover-model';

export type BrnPopoverOutcome =
	| { readonly kind: 'no-request' }
	| { readonly kind: 'granted'; readonly change: BrnPopoverChange }
	| { readonly kind: 'refused'; readonly requested: BrnPopoverChange; readonly fallback: BrnPopoverRefusal['kind'] };

export interface BrnPopoverTransition {
	readonly popover: HTMLElement | Comment;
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

export class BrnPopoverReporter {
	constructor(
		private readonly _observer: BrnPopoverObserver | null,
		private readonly _errors: ErrorHandler,
	) {}

	public report(
		popover: HTMLElement | Comment,
		event: BrnPopoverEvent,
		before: BrnPopoverState,
		after: BrnPopoverState,
		decision: BrnPopoverDecision,
	): void {
		const observer = this._observer;
		if (observer === null) return;
		const transition = brnPopoverTransition(popover, event, before, after, decision);
		queueMicrotask(() => {
			try {
				observer(transition);
			} catch (error) {
				this._errors.handleError(error);
			}
		});
	}
}

export function injectBrnPopoverReporter(): BrnPopoverReporter {
	return new BrnPopoverReporter(inject(BRN_POPOVER_OBSERVER), inject(ErrorHandler));
}

export function brnPopoverTransition(
	popover: HTMLElement | Comment,
	event: BrnPopoverEvent,
	before: BrnPopoverState,
	after: BrnPopoverState,
	decision: BrnPopoverDecision,
): BrnPopoverTransition {
	return { popover, event: event.type, from: before.kind, to: after.kind, outcome: brnPopoverOutcome(decision) };
}

function brnPopoverOutcome(decision: BrnPopoverDecision): BrnPopoverOutcome {
	switch (decision.kind) {
		case 'no-request': {
			return { kind: 'no-request' };
		}
		case 'granted': {
			return { kind: 'granted', change: decision.change };
		}
		case 'refused': {
			return { kind: 'refused', requested: decision.requested, fallback: decision.refusal.kind };
		}
	}
}
