import { requestCloseFor, staying } from './brn-popover-close-request';
import { brnStick } from './brn-popover-hover';
import type {
	BrnCloseBy,
	BrnHoverPatience,
	BrnLeavingReturn,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
	BrnPressInput,
} from './brn-popover-model';
import { brnPressGesture, brnPressSource } from './brn-popover-owner';
import {
	anchorTrigger,
	brnAsked,
	brnPressOf,
	brnPressOwner,
	ownerTrigger,
	pinCommands,
	pinned,
	unchanged,
	type BrnCloseFocus,
} from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function requestPressClose(
	state: OpenState,
	input: BrnPressInput,
	focus: BrnCloseFocus,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const by: BrnCloseBy = { kind: 'request', press: input };
	return requestCloseFor(state, { reason: 'trigger-press', focus, cause: 'dismissed', by }, context, staying(state));
}

function pressWhileLeaving(
	state: OpenState,
	returnsTo: BrnLeavingReturn,
	input: BrnPressInput,
	close: BrnPopoverStep,
): BrnPopoverStep {
	switch (returnsTo) {
		case 'following': {
			return brnStick(state, brnPressGesture(input), 'early-click');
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
					...pinCommands(state.modality, owner, brnPressSource(input)),
				],
				request: null,
			};
		}
	}
}

function pressByPatience(
	state: OpenState,
	patience: BrnHoverPatience,
	input: BrnPressInput,
	close: BrnPopoverStep,
): BrnPopoverStep {
	switch (patience) {
		case 'impatient':
		case 'held': {
			return brnStick(state, brnPressGesture(input), 'early-click');
		}
		case 'patient': {
			return close;
		}
	}
}

function pressOwnTrigger(state: OpenState, context: BrnPopoverContext, input: BrnPressInput): BrnPopoverStep {
	const close = requestPressClose(state, input, 'final', context);
	switch (state.mode.kind) {
		case 'pinned': {
			return close;
		}
		case 'hovering': {
			switch (state.mode.phase) {
				case 'leaving': {
					return pressWhileLeaving(state, state.mode.returnsTo, input, close);
				}
				case 'crossing': {
					return pressByPatience(state, state.mode.patience, input, close);
				}
				case 'impatient':
				case 'held':
				case 'patient': {
					return pressByPatience(state, state.mode.phase, input, close);
				}
			}
		}
	}
}

function pressWhileOpen(
	state: OpenState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const { trigger, input } = press;
	const current = ownerTrigger(state.owner);
	if (current === trigger) return pressOwnTrigger(state, context, input);
	const anchor = anchorTrigger(state.owner);
	if (anchor === trigger || anchor === null) {
		return requestPressClose(state, input, 'final', context);
	}
	const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger };
	if (context.controlled) {
		return { state, commands: [], ...brnAsked(request) };
	}
	const owner = brnPressOwner(trigger, input);
	const reposition: BrnPopoverCommand = { type: 'start-positioning', anchor: trigger };
	const next: OpenState = { ...state, owner, switchedFrom: current, mode: pinned('trigger-press') };
	switch (state.mode.kind) {
		case 'hovering': {
			return {
				state: next,
				commands: [reposition, ...pinCommands(state.modality, owner, brnPressSource(input))],
				...brnAsked(request),
			};
		}
		case 'pinned': {
			const pending: BrnPopoverCommand[] =
				state.mode.pendingOpen === null ? [] : [{ type: 'cancel-timer', timer: 'hover-open' }];
			return { state: next, commands: [reposition, ...pending], ...brnAsked(request) };
		}
	}
}

export function brnPressWhileOpen(
	state: OpenState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (brnPressOf(context, press.trigger)) {
		case 'ignored': {
			return unchanged(state);
		}
		case 'closes': {
			return requestPressClose(state, press.input, null, context);
		}
		case 'toggles': {
			return pressWhileOpen(state, press, context);
		}
	}
}
