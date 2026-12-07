import { type Signal, type WritableSignal, computed, signal } from '@angular/core';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverChange, BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';
import {
	type BrnChangeEvent,
	type BrnChangeVerdict,
	type BrnPendingChange,
	nextBrnChange,
} from './model/brn-popover-verdict';

export function brnDecideChange(
	request: BrnPopoverChange,
	output: { emit(details: BrnPopoverChangeDetails): void },
	popover: { answer(event: BrnChangeEvent): BrnChangeVerdict },
): BrnChangeVerdict {
	popover.answer({ type: 'asked', request });
	output.emit({
		open: request.open,
		reason: request.reason,
		trigger: request.trigger,
		cancel: () => {
			popover.answer({ type: 'cancel', request });
		},
		preventUnmountOnClose: () => {
			popover.answer({ type: 'hold', request });
		},
	});
	return popover.answer({ type: 'decided', request });
}

export class BrnPopoverStore {
	private readonly _store: WritableSignal<{ state: BrnPopoverState; pending: readonly BrnPendingChange[] }>;
	public readonly state: Signal<BrnPopoverState>;

	constructor(initial: BrnPopoverState) {
		this._store = signal({ state: initial, pending: [] });
		this.state = computed(() => this._store().state);
	}

	public settle(state: BrnPopoverState): void {
		this._store.update((store) => ({ ...store, state }));
	}

	public answer(event: BrnChangeEvent, popover: { send(event: BrnPopoverEvent): void }): BrnChangeVerdict {
		const step = nextBrnChange(this._store().pending, event);
		this._store.update((store) => ({ ...store, pending: step.pending }));
		if (step.event !== null) popover.send(step.event);
		return step.verdict;
	}
}
