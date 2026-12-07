import { signal } from '@angular/core';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverChange, BrnPopoverEvent } from './model/brn-popover-model';
import {
	type BrnChangeEvent,
	type BrnChangeVerdict,
	type BrnPendingChange,
	nextBrnChange,
} from './model/brn-popover-verdict';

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
