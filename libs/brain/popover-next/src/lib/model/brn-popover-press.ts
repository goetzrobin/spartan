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
type TriggerPress = Extract<BrnPopoverEvent, { type: 'trigger-press' }>;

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
	press: TriggerPress,
	close: BrnPopoverStep,
): BrnPopoverStep {
	switch (returnsTo) {
		case 'pinned-by-trigger-press':
		case 'pinned-by-early-click':
		case 'pinned-by-popup-press': {
			return close;
		}
		case 'following':
		case 'nested': {
			return brnStick(state, brnPressGesture(press.input, press.action), 'early-click');
		}
		case 'pinned-by-program': {
			const trigger = ownerTrigger(state.owner);
			if (trigger === null) return close;
			const owner = brnPressOwner({ ...press, trigger });
			return {
				state: { ...state, owner, mode: pinned('trigger-press', brnPressSource(press.input, press.action)) },
				commands: [
					{ type: 'cancel-timer', timer: 'hover-close' },
					{ type: 'cancel-timer', timer: 'patient-click' },
					...pinCommands(state.modality, owner, brnPressSource(press.input, press.action)),
				],
				request: null,
			};
		}
	}
}

function pressByPatience(
	state: OpenState,
	patience: BrnHoverPatience,
	press: TriggerPress,
	close: BrnPopoverStep,
): BrnPopoverStep {
	switch (patience) {
		case 'impatient':
		case 'held': {
			return brnStick(state, brnPressGesture(press.input, press.action), 'early-click');
		}
		case 'patient': {
			return close;
		}
	}
}

function pressOwnTrigger(state: OpenState, context: BrnPopoverContext, press: TriggerPress): BrnPopoverStep {
	const close = requestPressClose(state, press.input, 'final', context);
	switch (state.mode.kind) {
		case 'pinned': {
			return close;
		}
		case 'hovering': {
			switch (state.mode.phase) {
				case 'away':
				case 'leaving': {
					return pressWhileLeaving(state, state.mode.returnsTo, press, close);
				}
				case 'crossing':
				case 'nested':
				case 'interacted': {
					return pressByPatience(state, state.mode.patience, press, close);
				}
				case 'impatient':
				case 'held':
				case 'patient': {
					return pressByPatience(state, state.mode.phase, press, close);
				}
			}
		}
	}
}

function pressWhileOpen(state: OpenState, press: TriggerPress, context: BrnPopoverContext): BrnPopoverStep {
	const { trigger, input, action } = press;
	const current = ownerTrigger(state.owner);
	if (current === trigger) return pressOwnTrigger(state, context, press);
	const anchor = anchorTrigger(state.owner);
	if (anchor === trigger || anchor === null) {
		return requestPressClose(state, input, 'final', context);
	}
	const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger };
	if (context.controlled) {
		return { state, commands: [], ...brnAsked(request) };
	}
	const owner = brnPressOwner(press);
	const reposition: BrnPopoverCommand = { type: 'start-positioning', anchor: trigger };
	const source = brnPressSource(input, action);
	const next: OpenState = { ...state, owner, switchedFrom: current, mode: pinned('trigger-press', source) };
	switch (state.mode.kind) {
		case 'hovering': {
			return {
				state: next,
				commands: [reposition, ...pinCommands(state.modality, owner, source)],
				...brnAsked(request),
			};
		}
		case 'pinned': {
			const pending: BrnPopoverCommand[] =
				state.mode.pendingOpen === null ? [] : [{ type: 'cancel-timer', timer: 'hover-open' }];
			const kept: OpenState = { ...next, mode: pinned('trigger-press', state.mode.source) };
			return { state: kept, commands: [reposition, ...pending], ...brnAsked(request) };
		}
	}
}

export function brnPressWhileOpen(state: OpenState, press: TriggerPress, context: BrnPopoverContext): BrnPopoverStep {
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
