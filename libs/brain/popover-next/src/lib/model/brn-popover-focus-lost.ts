import type { BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { ownerSource, ownerTrigger } from './brn-popover-owner';

export function brnPopupFocusLost(state: BrnPopoverState): BrnPopoverStep {
	switch (state.kind) {
		case 'open': {
			const owner = state.owner;
			return {
				state,
				commands: [
					{
						type: 'focus',
						target: 'popup',
						when: 'next-frame-if-dropped',
						trigger: ownerTrigger(owner),
						source: ownerSource(owner),
						ring: 'browser',
					},
				],
				request: null,
			};
		}
		case 'closed':
		case 'closing':
		case 'destroyed': {
			return { state, commands: [], request: null };
		}
	}
}
