import type {
	BrnLeavingReturn,
	BrnPendingOpen,
	BrnPinnedSince,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
	BrnPressInput,
	BrnTriggerId,
} from './brn-popover-model';
import {
	BRN_PATIENT_CLICK_MS,
	type PinnedMode,
	brnHandsOverOnHover,
	brnHoverOwner,
	brnHoverReason,
	leaveModeCommands,
	ownerTrigger,
	pinCommands,
	pinned,
	requestHoverClose,
	unchanged,
	unpinCommands,
} from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type EnterEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' }>;
type LeaveEvent = Extract<BrnPopoverEvent, { type: 'hover-leave' }>;
type RevokeEvent = Extract<BrnPopoverEvent, { type: 'hover-revoked' }>;
type HoveringMode = Extract<BrnPopoverMode, { kind: 'hovering' }>;
type TimerEvent = Extract<BrnPopoverEvent, { type: 'timer-elapsed' }>;

const patientTimer: BrnPopoverCommand = {
	type: 'start-timer',
	timer: 'patient-click',
	ms: BRN_PATIENT_CLICK_MS,
	trigger: null,
};
const cancelSwitch: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };
const cancelClose: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-close' };

function step(state: BrnPopoverState, ...commands: BrnPopoverCommand[]): BrnPopoverStep {
	return { state, commands, request: null };
}

function switchTo(
	state: OpenState,
	trigger: BrnTriggerId,
	context: BrnPopoverContext,
	via: BrnPendingOpen['via'],
): BrnPopoverStep {
	const owner = brnHoverOwner(trigger, via);
	const request: BrnPopoverChange = { open: true, reason: brnHoverReason(owner), trigger };
	if (context.controlled) return { state, commands: [], request };
	return {
		state: { ...state, owner, switchedFrom: ownerTrigger(state.owner), mode: { kind: 'hovering', phase: 'impatient' } },
		commands: [
			...leaveModeCommands(state),
			cancelSwitch,
			cancelClose,
			{ type: 'start-positioning', anchor: trigger },
			patientTimer,
		],
		request,
	};
}

export function brnStick(state: OpenState, input: BrnPressInput | null, since: BrnPinnedSince): BrnPopoverStep {
	return step(
		{ ...state, mode: pinned(since) },
		cancelClose,
		{ type: 'cancel-timer', timer: 'patient-click' },
		...pinCommands(state.modality, state.owner, input),
	);
}

function enterAnotherTrigger(state: OpenState, event: EnterEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (!brnHandsOverOnHover(state.owner)) return unchanged(state);
	if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
	const via = event.via;
	switch (state.mode.kind) {
		case 'hovering': {
			return switchTo(state, event.trigger, context, via);
		}
		case 'pinned': {
			return step(
				{ ...state, mode: { ...state.mode, pendingOpen: { trigger: event.trigger, via } } },
				{ type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger },
			);
		}
	}
}

function comeBackWhileLeaving(state: OpenState, returnsTo: BrnLeavingReturn): BrnPopoverStep {
	switch (returnsTo) {
		case 'pinned-by-program': {
			return step(
				{ ...state, mode: pinned('program') },
				cancelClose,
				...pinCommands(state.modality, state.owner, null),
			);
		}
		case 'following': {
			return step({ ...state, mode: { kind: 'hovering', phase: 'impatient' } }, cancelClose, patientTimer);
		}
	}
}

function enterOwnTrigger(state: OpenState): BrnPopoverStep {
	switch (state.mode.kind) {
		case 'pinned': {
			return unchanged(state);
		}
		case 'hovering': {
			switch (state.mode.phase) {
				case 'leaving': {
					return comeBackWhileLeaving(state, state.mode.returnsTo);
				}
				case 'impatient':
				case 'patient': {
					return unchanged(state);
				}
			}
		}
	}
}

function leavePinned(state: OpenState, mode: PinnedMode, event: LeaveEvent): BrnPopoverStep {
	const stay = step({ ...state, mode: { ...mode, pendingOpen: null } }, cancelSwitch);
	switch (mode.since) {
		case 'trigger-press':
		case 'early-click':
		case 'popup-press': {
			return stay;
		}
		case 'program': {
			return leaveProgramPin(state, event, stay);
		}
	}
}

function leaveProgramPin(state: OpenState, event: LeaveEvent, stay: BrnPopoverStep): BrnPopoverStep {
	switch (event.from) {
		case 'other-trigger':
		case 'popup': {
			return stay;
		}
		case 'owner-trigger': {
			return step(
				{ ...state, mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'pinned-by-program' } },
				cancelSwitch,
				...unpinCommands(state.modality),
				{ type: 'start-timer', timer: 'hover-close', ms: event.closeDelay, trigger: null },
			);
		}
	}
}

function leaveWhileOpen(state: OpenState, event: LeaveEvent): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'pinned': {
			return leavePinned(state, mode, event);
		}
		case 'hovering': {
			switch (mode.phase) {
				case 'leaving': {
					return step(state, cancelSwitch);
				}
				case 'impatient':
				case 'patient': {
					return step(
						{ ...state, mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'following' } },
						cancelSwitch,
						{
							type: 'start-timer',
							timer: 'hover-close',
							ms: event.closeDelay,
							trigger: null,
						},
					);
				}
			}
		}
	}
}

function revokedMode(mode: HoveringMode): HoveringMode {
	switch (mode.phase) {
		case 'leaving': {
			return mode;
		}
		case 'impatient':
		case 'patient': {
			return { kind: 'hovering', phase: 'leaving', returnsTo: 'following' };
		}
	}
}

function revokeHovering(
	state: OpenState,
	mode: HoveringMode,
	event: RevokeEvent,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (event.closeDelay === 0) return requestHoverClose(state, context);
	return step({ ...state, mode: revokedMode(mode) }, cancelSwitch, {
		type: 'start-timer',
		timer: 'hover-close',
		ms: event.closeDelay,
		trigger: null,
	});
}

function revokeWhileOpen(state: OpenState, event: RevokeEvent, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'pinned': {
			return step({ ...state, mode: { ...mode, pendingOpen: null } }, cancelSwitch);
		}
		case 'hovering': {
			return revokeHovering(state, mode, event, context);
		}
	}
}

function switchWhenPending(state: OpenState, event: TimerEvent, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return unchanged(state);
		}
		case 'pinned': {
			const pending = mode.pendingOpen;
			if (pending === null) return unchanged(state);
			if (event.trigger !== pending.trigger) return unchanged(state);
			const settled = { ...state, mode: { ...mode, pendingOpen: null } };
			if (pending.trigger === ownerTrigger(state.owner)) return unchanged(settled);
			if (context.disabledTriggers.has(pending.trigger)) return unchanged(settled);
			return switchTo(settled, pending.trigger, context, pending.via);
		}
	}
}

function timerWhileOpen(state: OpenState, event: TimerEvent, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (event.timer) {
		case 'hover-close': {
			return mode.kind === 'hovering' && mode.phase === 'leaving'
				? requestHoverClose(state, context)
				: unchanged(state);
		}
		case 'patient-click': {
			return mode.kind === 'hovering' && mode.phase === 'impatient'
				? unchanged({ ...state, mode: { ...mode, phase: 'patient' } })
				: unchanged(state);
		}
		case 'hover-open': {
			return switchWhenPending(state, event, context);
		}
	}
}

export function hoverWhileOpen(
	state: OpenState,
	event: EnterEvent | LeaveEvent | RevokeEvent | TimerEvent | Extract<BrnPopoverEvent, { type: 'popup-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (event.type) {
		case 'hover-enter': {
			return event.trigger === ownerTrigger(state.owner)
				? enterOwnTrigger(state)
				: enterAnotherTrigger(state, event, context);
		}
		case 'hover-leave': {
			return leaveWhileOpen(state, event);
		}
		case 'hover-revoked': {
			return revokeWhileOpen(state, event, context);
		}
		case 'timer-elapsed': {
			return timerWhileOpen(state, event, context);
		}
		case 'popup-press': {
			switch (state.mode.kind) {
				case 'hovering': {
					return brnStick(state, null, 'popup-press');
				}
				case 'pinned': {
					return unchanged(state);
				}
			}
		}
	}
}
