import { requestClose } from './brn-popover-close-request';
import type {
	BrnInputSource,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { ownerTrigger, unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

const TAB: BrnInputSource = { kind: 'tab' };

function focusStep(state: OpenState, target: 'popup-initial' | 'popup-first' | 'popup-last'): BrnPopoverStep {
	return {
		state,
		commands: [{ type: 'focus', target, when: 'always', trigger: null, source: TAB, ring: 'browser' }],
		request: null,
	};
}

type Guard = Extract<BrnPopoverEvent, { type: 'focus-guard' }>['guard'];

function triggerGuard(
	state: OpenState,
	guard: Extract<Guard, 'after-trigger' | 'before-trigger'>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.mode.kind) {
		case 'hovering': {
			return unchanged(state);
		}
		case 'pinned': {
			switch (guard) {
				case 'after-trigger': {
					return focusStep(state, 'popup-initial');
				}
				case 'before-trigger': {
					return requestClose(state, 'focus-out', 'before-trigger', context);
				}
			}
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
					if (context.closeOnFocusOut) return requestClose(state, 'focus-out', 'after-trigger', context);
					const after: BrnPopoverCommand = {
						type: 'focus',
						target: 'after-trigger',
						when: 'always',
						trigger: ownerTrigger(state.owner),
						source: TAB,
						ring: 'browser',
					};
					return { state, commands: [after], request: null };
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
