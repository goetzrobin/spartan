import { brnStick } from './brn-popover-hover';
import type {
	BrnLeavingReturn,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
	BrnPressInput,
} from './brn-popover-model';
import { brnPressOwner, ownerTrigger, pinCommands, pinned, requestClose } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function pressWhileLeaving(
	state: OpenState,
	returnsTo: BrnLeavingReturn,
	input: BrnPressInput,
	close: BrnPopoverStep,
): BrnPopoverStep {
	switch (returnsTo) {
		case 'following': {
			return brnStick(state, input, 'early-click');
		}
		case 'pinned-by-program': {
			const trigger = ownerTrigger(state.owner);
			if (trigger === null) return close;
			const owner = brnPressOwner(trigger, input);
			return {
				state: { ...state, owner, mode: pinned('trigger-press') },
				commands: [
					{ type: 'cancel-timer', timer: 'hover-close' },
					{ type: 'cancel-timer', timer: 'patient-click' },
					...pinCommands(state.modality, owner, input),
				],
				request: null,
			};
		}
	}
}

export function pressOwnTrigger(state: OpenState, context: BrnPopoverContext, input: BrnPressInput): BrnPopoverStep {
	const close = requestClose(state, 'trigger-press', 'final', context);
	switch (state.mode.kind) {
		case 'pinned': {
			return close;
		}
		case 'hovering': {
			switch (state.mode.phase) {
				case 'impatient': {
					return brnStick(state, input, 'early-click');
				}
				case 'leaving': {
					return pressWhileLeaving(state, state.mode.returnsTo, input, close);
				}
				case 'patient': {
					return close;
				}
			}
		}
	}
}
