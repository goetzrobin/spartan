import type {
	BrnInputSource,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnHoldsFocus, ownerTrigger, unchanged } from './brn-popover-steps';
import { brnFocusBeside, brnTabOut } from './brn-popover-tab-out';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

const TAB: BrnInputSource = { kind: 'tab' };

function focusStep(state: OpenState, target: 'popup-initial' | 'popup-first' | 'popup-last'): BrnPopoverStep {
	return {
		state,
		commands: [{ type: 'focus', target, when: 'always', trigger: null, source: TAB }],
		request: null,
	};
}

type Guard = Extract<BrnPopoverEvent, { type: 'focus-guard' }>['guard'];

function triggerGuard(
	state: OpenState,
	guard: Extract<Guard, 'after-trigger' | 'before-trigger'>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (!brnHoldsFocus(state)) return unchanged(state);
	switch (guard) {
		case 'after-trigger': {
			return focusStep(state, 'popup-first');
		}
		case 'before-trigger': {
			return brnTabOut(state, 'before-trigger', context);
		}
	}
}

function popupGuard(
	state: OpenState,
	guard: Extract<Guard, 'before-popup' | 'after-popup'>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.modality.focus) {
		case 'trapped': {
			return focusStep(state, guard === 'before-popup' ? 'popup-last' : 'popup-first');
		}
		case 'free': {
			switch (guard) {
				case 'before-popup': {
					const trigger = ownerTrigger(state.owner);
					return {
						state,
						commands: [{ type: 'focus', target: 'trigger', when: 'always', trigger, source: TAB, ring: 'browser' }],
						request: null,
					};
				}
				case 'after-popup': {
					if (context.closeOnFocusOut) return brnTabOut(state, 'after-trigger', context);
					return { state, commands: [brnFocusBeside(state, 'after-trigger')], request: null };
				}
			}
		}
	}
}

export function brnGuardWhileOpen(state: OpenState, guard: Guard, context: BrnPopoverContext): BrnPopoverStep {
	switch (guard) {
		case 'after-trigger':
		case 'before-trigger': {
			return triggerGuard(state, guard, context);
		}
		case 'before-popup':
		case 'after-popup': {
			return popupGuard(state, guard, context);
		}
	}
}
