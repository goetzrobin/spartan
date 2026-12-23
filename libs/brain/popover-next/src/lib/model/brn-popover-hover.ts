import type { BrnHoverTimerElapsed } from './brn-popover-area-release';
import { requestHoverClose } from './brn-popover-close-request';
import { brnKeepHoverPress, brnLeaveKeepsInteracted } from './brn-popover-interacted';
import type { BrnHoverEnd } from './brn-popover-leave';
import { brnGoAway, brnPointerLeaves, leaveHovering } from './brn-popover-leaving';
import type { BrnAwayMode, BrnAwayUntil } from './brn-popover-leaving-model';
import type {
	BrnInputSource,
	BrnPendingOpen,
	BrnPinnedSince,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerGesture,
} from './brn-popover-model';
import { brnHandsOverOnHover } from './brn-popover-owner';
import { brnPatienceElapsed, BRN_PATIENT_TIMER as patientTimer } from './brn-popover-patience';
import { brnBackToPin } from './brn-popover-sibling';
import {
	type PinnedMode,
	brnAsked,
	brnHoverOwner,
	brnHoverReason,
	leaveModeCommands,
	opensAtOnce,
	ownerTrigger,
	pinCommands,
	pinned,
	unchanged,
	unpinCommands,
} from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type EnterEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' }>;
type TimerEvent = BrnHoverTimerElapsed;
type HoveringMode = Extract<BrnPopoverMode, { kind: 'hovering' }>;
type LeavingMode = Extract<HoveringMode, { phase: 'leaving' }>;

const cancelSwitch: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };
const cancelClose: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-close' };

function step(state: BrnPopoverState, ...commands: BrnPopoverCommand[]): BrnPopoverStep {
	return { state, commands, request: null };
}

function switchTo(state: OpenState, pending: BrnPendingOpen, context: BrnPopoverContext): BrnPopoverStep {
	const { trigger } = pending;
	const owner = brnHoverOwner(pending);
	const request: BrnPopoverChange = { open: true, reason: brnHoverReason(pending.via), trigger };
	if (context.controlled) return { state, commands: [], ...brnAsked(request) };
	return {
		state: { ...state, owner, switchedFrom: ownerTrigger(state.owner), mode: { kind: 'hovering', phase: 'impatient' } },
		commands: [
			...leaveModeCommands(state),
			cancelSwitch,
			cancelClose,
			{ type: 'start-positioning', anchor: trigger },
			patientTimer,
		],
		...brnAsked(request),
	};
}

export function brnStick(state: OpenState, gesture: BrnTriggerGesture | null, since: BrnPinnedSince): BrnPopoverStep {
	const source: BrnInputSource | null = gesture === null ? null : { kind: 'trigger', gesture };
	return step(
		{ ...state, mode: pinned(since, source) },
		cancelClose,
		{ type: 'cancel-timer', timer: 'patient-click' },
		...pinCommands(state.modality, state.owner, source),
	);
}

function enterAnotherTrigger(state: OpenState, event: EnterEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (!brnHandsOverOnHover(state.owner)) return unchanged(state);
	if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
	const pending: BrnPendingOpen = { trigger: event.trigger, via: event.via, warm: event.warm };
	switch (state.mode.kind) {
		case 'hovering': {
			return switchTo(state, pending, context);
		}
		case 'pinned': {
			if (opensAtOnce(event)) {
				return switchTo({ ...state, mode: { ...state.mode, pendingOpen: null } }, pending, context);
			}
			return step(
				{ ...state, mode: { ...state.mode, pendingOpen: pending } },
				{ type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger },
			);
		}
	}
}

function comeBack(state: OpenState, mode: LeavingMode | BrnAwayMode): BrnPopoverStep {
	switch (mode.returnsTo) {
		case 'pinned-by-program':
		case 'pinned-by-trigger-press':
		case 'pinned-by-early-click':
		case 'pinned-by-popup-press': {
			return brnBackToPin(state, mode);
		}
		case 'following':
		case 'nested': {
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
				case 'away':
				case 'leaving': {
					return comeBack(state, state.mode);
				}
				case 'crossing':
				case 'nested': {
					return unchanged({ ...state, mode: { kind: 'hovering', phase: state.mode.patience } });
				}
				case 'impatient':
				case 'held':
				case 'patient':
				case 'interacted': {
					return unchanged(state);
				}
			}
		}
	}
}

function leavePinned(state: OpenState, mode: PinnedMode, end: BrnHoverEnd, context: BrnPopoverContext): BrnPopoverStep {
	const stay = step({ ...state, mode: { ...mode, pendingOpen: null } }, cancelSwitch);
	switch (mode.since) {
		case 'trigger-press':
		case 'early-click':
		case 'popup-press': {
			return stay;
		}
		case 'program': {
			return releasesProgramPin(state, end, context) ? releaseProgramPin(state, mode, end, context) : stay;
		}
	}
}

function releasesProgramPin(state: OpenState, end: BrnHoverEnd, context: BrnPopoverContext): boolean {
	switch (context.programPinReleasedBy) {
		case 'any-leave': {
			return true;
		}
		case 'owner-leave': {
			return ownerLeft(state, end);
		}
	}
}

function ownerLeft(state: OpenState, end: BrnHoverEnd): boolean {
	switch (end.from.kind) {
		case 'popup': {
			return false;
		}
		case 'trigger': {
			return end.from.trigger === ownerTrigger(state.owner);
		}
	}
}

function releaseProgramPin(
	state: OpenState,
	mode: PinnedMode,
	end: BrnHoverEnd,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (end.awaits === 'nothing' || context.nestedOpen.length === 0) return leaveProgramPin(state, mode, end);
	const { exit, source } = mode;
	const until: BrnAwayUntil = { kind: 'nested-closed', nested: context.nestedOpen };
	const away: BrnAwayMode = { kind: 'hovering', phase: 'away', until, returnsTo: 'pinned-by-program', exit, source };
	return brnGoAway(state, away, ...unpinCommands(state.modality));
}

function leaveProgramPin(state: OpenState, mode: PinnedMode, end: BrnHoverEnd): BrnPopoverStep {
	return step(
		{
			...state,
			mode: {
				kind: 'hovering',
				phase: 'leaving',
				returnsTo: 'pinned-by-program',
				endReason: end.endReason,
				exit: mode.exit,
				source: mode.source,
			},
		},
		cancelSwitch,
		...unpinCommands(state.modality),
		{ type: 'start-timer', timer: 'hover-close', ms: end.closeDelay, trigger: null },
	);
}

export function brnHoverEnded(state: OpenState, end: BrnHoverEnd, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'pinned': {
			return leavePinned(state, mode, end, context);
		}
		case 'hovering': {
			if (brnLeaveKeepsInteracted(mode, end.endReason)) return unchanged(state);
			switch (end.awaits) {
				case 'nested': {
					return brnPointerLeaves(state, mode, end.closeDelay, context);
				}
				case 'nothing': {
					return leaveHovering(state, mode, end.closeDelay, end.endReason);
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
			return switchTo(settled, pending, context);
		}
	}
}

function timerWhileOpen(state: OpenState, event: TimerEvent, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (event.timer) {
		case 'hover-close': {
			return mode.kind === 'hovering' && mode.phase === 'leaving'
				? requestHoverClose(state, mode.endReason, context)
				: unchanged(state);
		}
		case 'patient-click': {
			return brnPatienceElapsed(state);
		}
		case 'hover-open': {
			return switchWhenPending(state, event, context);
		}
		case 'hover-intent': {
			return mode.kind === 'hovering' && mode.phase === 'crossing' && mode.aim === 'triangle'
				? brnPointerLeaves(state, mode, mode.closeDelay, context)
				: unchanged(state);
		}
	}
}

export function hoverWhileOpen(
	state: OpenState,
	event: EnterEvent | TimerEvent | Extract<BrnPopoverEvent, { type: 'popup-press' | 'popup-opener-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (event.type) {
		case 'hover-enter': {
			return event.trigger === ownerTrigger(state.owner)
				? enterOwnTrigger(state)
				: enterAnotherTrigger(state, event, context);
		}
		case 'timer-elapsed': {
			return timerWhileOpen(state, event, context);
		}
		case 'popup-press':
		case 'popup-opener-press': {
			if (state.mode.kind === 'pinned') return unchanged(state);
			if (context.popupPress === 'pins') return brnStick(state, null, 'popup-press');
			return brnKeepHoverPress(state, state.mode, event);
		}
	}
}
