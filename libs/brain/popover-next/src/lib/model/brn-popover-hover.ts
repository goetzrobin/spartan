import type {
	BrnHoverPhase,
	BrnPendingOpen,
	BrnPinnedSince,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverInput,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import {
	BRN_PATIENT_CLICK_MS,
	type PinnedMode,
	brnHoverOwner,
	brnHoverReason,
	brnHoverVia,
	leaveModeCommands,
	ownerInput,
	ownerTrigger,
	pinCommands,
	pinned,
	requestClose,
	unchanged,
	unpinCommands,
} from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type EnterEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' }>;
type LeaveEvent = Extract<BrnPopoverEvent, { type: 'hover-leave' }>;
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

function hoverPhase(mode: BrnPopoverMode): BrnHoverPhase | null {
	switch (mode.kind) {
		case 'hovering': {
			return mode.phase;
		}
		case 'pinned': {
			return null;
		}
	}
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

function stick(state: OpenState, input: BrnPopoverInput | null, since: BrnPinnedSince): BrnPopoverStep {
	return step(
		{ ...state, mode: pinned(since) },
		cancelClose,
		{ type: 'cancel-timer', timer: 'patient-click' },
		...pinCommands(state.modality, state.owner, input),
	);
}

function enterAnotherTrigger(state: OpenState, event: EnterEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (ownerInput(state.owner) === 'touch') return unchanged(state);
	if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
	const via = brnHoverVia(event.focus);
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

function comeBackWhileLeaving(state: OpenState): BrnPopoverStep {
	switch (state.owner.kind) {
		case 'program': {
			return step({ ...state, mode: pinned('open') }, cancelClose, ...pinCommands(state.modality, state.owner, null));
		}
		case 'trigger': {
			return step({ ...state, mode: { kind: 'hovering', phase: 'impatient' } }, cancelClose, patientTimer);
		}
	}
}

function enterOwnTrigger(state: OpenState): BrnPopoverStep {
	switch (hoverPhase(state.mode)) {
		case 'leaving': {
			return comeBackWhileLeaving(state);
		}
		case 'impatient':
		case 'patient':
		case null: {
			return unchanged(state);
		}
	}
}

function leavePinned(state: OpenState, mode: PinnedMode, event: LeaveEvent): BrnPopoverStep {
	const stay = step({ ...state, mode: { ...mode, pendingOpen: null } }, cancelSwitch);
	switch (mode.since) {
		case 'trigger-press':
		case 'popup-press': {
			return stay;
		}
		case 'open': {
			switch (state.owner.kind) {
				case 'trigger': {
					return stay;
				}
				case 'program': {
					if (event.from !== 'trigger') return stay;
					return step(
						{ ...state, mode: { kind: 'hovering', phase: 'leaving' } },
						cancelSwitch,
						...unpinCommands(state.modality),
						{ type: 'start-timer', timer: 'hover-close', ms: event.closeDelay, trigger: null },
					);
				}
			}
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
					return step({ ...state, mode: { ...mode, phase: 'leaving' } }, cancelSwitch, {
						type: 'start-timer',
						timer: 'hover-close',
						ms: event.closeDelay,
						trigger: null,
					});
				}
			}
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
			return switchTo(state, pending.trigger, context, pending.via);
		}
	}
}

function timerWhileOpen(state: OpenState, event: TimerEvent, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (event.timer) {
		case 'hover-close': {
			return hoverPhase(mode) === 'leaving'
				? requestClose(state, brnHoverReason(state.owner), null, context)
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
	event: EnterEvent | LeaveEvent | TimerEvent | Extract<BrnPopoverEvent, { type: 'popup-press' }>,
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
		case 'timer-elapsed': {
			return timerWhileOpen(state, event, context);
		}
		case 'popup-press': {
			switch (state.mode.kind) {
				case 'hovering': {
					return stick(state, null, 'popup-press');
				}
				case 'pinned': {
					return unchanged(state);
				}
			}
		}
	}
}

export function pressOwnTrigger(state: OpenState, context: BrnPopoverContext, input: BrnPopoverInput): BrnPopoverStep {
	switch (hoverPhase(state.mode)) {
		case 'impatient':
		case 'leaving': {
			return stick(state, input, 'trigger-press');
		}
		case 'patient':
		case null: {
			return requestClose(state, 'trigger-press', 'final', context);
		}
	}
}
