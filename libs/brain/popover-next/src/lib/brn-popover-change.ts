import { signal } from '@angular/core';
import type { BrnChangeVerdict, BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverChange, BrnPopoverContext, BrnPopoverEvent, BrnPopoverStep } from './model/brn-popover-model';
import { nextBrnPopoverState } from './model/brn-popover-transition';

export interface BrnPendingChange {
	readonly request: BrnPopoverChange;
	readonly cancelled: boolean;
	readonly held: boolean;
}

export type BrnChangeEvent =
	| { type: 'asked'; request: BrnPopoverChange }
	| { type: 'cancel'; request: BrnPopoverChange }
	| { type: 'hold'; request: BrnPopoverChange }
	| { type: 'decided'; request: BrnPopoverChange };

export interface BrnChangeStep {
	readonly pending: readonly BrnPendingChange[];
	readonly verdict: BrnChangeVerdict;
	readonly event: BrnPopoverEvent | null;
}

function answered(
	pending: readonly BrnPendingChange[],
	found: BrnPendingChange,
	next: BrnPendingChange,
): BrnChangeStep {
	return { pending: pending.map((entry) => (entry === found ? next : entry)), verdict: 'allow', event: null };
}

export function nextBrnChange(pending: readonly BrnPendingChange[], event: BrnChangeEvent): BrnChangeStep {
	const found = pending.find((entry) => entry.request === event.request);
	const same: BrnChangeStep = { pending, verdict: 'allow', event: null };
	switch (event.type) {
		case 'asked': {
			return { ...same, pending: [...pending, { request: event.request, cancelled: false, held: false }] };
		}
		case 'cancel': {
			return found === undefined ? same : answered(pending, found, { ...found, cancelled: true });
		}
		case 'hold': {
			if (event.request.open) return same;
			if (found !== undefined) return answered(pending, found, { ...found, held: true });
			return { ...same, event: { type: 'hold', reason: event.request.reason } };
		}
		case 'decided': {
			if (found === undefined) return same;
			const rest = pending.filter((entry) => entry !== found);
			if (found.cancelled) return { pending: rest, verdict: 'cancel', event: null };
			return { pending: rest, verdict: found.held ? 'hold' : 'allow', event: null };
		}
	}
}

export class BrnPopoverChanges {
	private readonly _pending = signal<readonly BrnPendingChange[]>([]);

	public decide(
		request: BrnPopoverChange,
		output: { emit(details: BrnPopoverChangeDetails): void },
		popover: { send(event: BrnPopoverEvent): void },
	): BrnChangeVerdict {
		const answer = (event: BrnChangeEvent): BrnChangeVerdict => {
			const step = nextBrnChange(this._pending(), event);
			this._pending.set(step.pending);
			if (step.event !== null) popover.send(step.event);
			return step.verdict;
		};
		answer({ type: 'asked', request });
		output.emit({
			open: request.open,
			reason: request.reason,
			trigger: request.trigger,
			cancel: () => {
				answer({ type: 'cancel', request });
			},
			preventUnmountOnClose: () => {
				answer({ type: 'hold', request });
			},
		});
		return answer({ type: 'decided', request });
	}
}

export function brnThenHold(
	step: BrnPopoverStep,
	request: BrnPopoverChange,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const held = nextBrnPopoverState(step.state, { type: 'hold', reason: request.reason }, context);
	return { state: held.state, commands: [...step.commands, ...held.commands], request: step.request };
}
