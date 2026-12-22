import type { BrnFocusable } from './brn-popover-focus-model';
import type { BrnPopoverCommand, BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { ownerSource, ownerTrigger } from './brn-popover-owner';

const POPUP_NOW: BrnPopoverCommand = { type: 'focus', target: 'popup-now' };

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function recoveryOf(
	state: OpenState,
	lastTabbable: BrnFocusable | null,
	context: BrnPopoverContext,
): BrnPopoverCommand {
	switch (context.focusRecovery) {
		case 'popup': {
			return {
				type: 'focus',
				target: 'popup',
				when: 'next-frame-if-dropped',
				trigger: ownerTrigger(state.owner),
				source: ownerSource(state.owner),
			};
		}
		case 'tabbable': {
			return { type: 'focus', target: 'recovered', lastTabbable };
		}
	}
}

export function brnPopupFocusLost(
	state: BrnPopoverState,
	lastTabbable: BrnFocusable | null,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.kind) {
		case 'open': {
			return { state, commands: [POPUP_NOW, recoveryOf(state, lastTabbable, context)], request: null };
		}
		case 'closed':
		case 'closing':
		case 'suspended':
		case 'destroyed': {
			return { state, commands: [], request: null };
		}
	}
}
