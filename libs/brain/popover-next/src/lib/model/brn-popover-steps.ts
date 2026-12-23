import { brnAreaReleaseTimer } from './brn-popover-area-timer';
import { brnCloseFocusCommands, brnFocusReadsTree } from './brn-popover-close-focus';
import type { BrnParentRelease } from './brn-popover-command';
import { BRN_ENTERING_OWN, BRN_NOT_ENTERING } from './brn-popover-entering';
import { brnOpenedByPointerHover } from './brn-popover-hover-change';
import type {
	BrnCloseRequest,
	BrnFocusScope,
	BrnHoverFocus,
	BrnInputSource,
	BrnPatienceAtOpen,
	BrnPinnedSince,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverModality,
	BrnPopoverMode,
	BrnPopoverOwner,
	BrnPopoverPlacedBy,
	BrnPopoverRefusal,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerGesture,
	BrnTriggerId,
	BrnTriggerPress,
} from './brn-popover-model';
import { anchorTrigger, ownerSource, ownerTrigger } from './brn-popover-owner';
import { brnPatienceCommands } from './brn-popover-patience';
import { brnPlacedByAtOpen } from './brn-popover-placed-by';
import type { BrnDecidedClose } from './brn-popover-request-model';
import { brnLockCommands, brnScrollLock } from './brn-popover-scroll-lock';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
export type PinnedMode = Extract<BrnPopoverMode, { kind: 'pinned' }>;

export type BrnStateEvent = Exclude<
	BrnPopoverEvent,
	{
		type:
			| 'trigger-renamed'
			| 'trigger-recycled'
			| 'payload-changed'
			| 'behavior-placement-changed'
			| 'positioned'
			| 'popup-focus-lost';
	}
>;

export type { BrnCloseFocus } from './brn-popover-model';

export {
	anchorTrigger,
	brnAreaOwner,
	brnHoverOwner,
	brnHoverReason,
	brnPressOwner,
	brnProgramRequest,
	ownerTrigger,
	programOwner,
} from './brn-popover-owner';

export function opensAtOnce(enter: Pick<Extract<BrnPopoverEvent, { type: 'hover-enter' }>, 'delay' | 'warm'>): boolean {
	return enter.delay === 0 || enter.warm;
}

export function brnAsked(
	request: BrnPopoverChange | null,
): { request: null } | { request: BrnPopoverChange; refused: BrnPopoverRefusal } {
	return request === null ? { request } : { request, refused: { kind: 'unchanged' } };
}

export function brnPressOf(context: BrnPopoverContext, trigger: BrnTriggerId): BrnTriggerPress {
	if (context.disabledTriggers.has(trigger)) return 'ignored';
	return context.triggerPress.get(trigger) ?? context.unlistedTriggerPress;
}

export function brnSwipeOpens(context: BrnPopoverContext, trigger: BrnTriggerId): boolean {
	return context.triggerPress.has(trigger) && !context.disabledTriggers.has(trigger);
}

export function unchanged(state: BrnPopoverState): BrnPopoverStep {
	return { state, commands: [], request: null };
}

function focusScope(context: BrnPopoverContext): BrnFocusScope {
	if (context.modal === 'trap-focus') return 'trapped';
	if (!context.modal) return 'free';
	return context.closePart ? 'trapped' : 'free';
}

export function brnModality(context: BrnPopoverContext, placedBy: BrnPopoverPlacedBy): BrnPopoverModality {
	return {
		focus: focusScope(context),
		modal: context.modal,
		scrollLock: brnScrollLock(context, placedBy),
	};
}

export function pinned(since: BrnPinnedSince, source: BrnInputSource | null): PinnedMode {
	return { kind: 'pinned', since, pendingOpen: null, exit: 'untracked', source };
}

function gestureModeAtOpen(gesture: BrnTriggerGesture, patience: BrnPatienceAtOpen): BrnPopoverMode {
	switch (gesture.kind) {
		case 'hover': {
			return { kind: 'hovering', phase: patience };
		}
		case 'press': {
			return pinned('trigger-press', { kind: 'trigger', gesture });
		}
	}
}

function modeAtOpen(owner: BrnPopoverOwner, patience: BrnPatienceAtOpen): BrnPopoverMode {
	switch (owner.kind) {
		case 'trigger': {
			return gestureModeAtOpen(owner.gesture, patience);
		}
		case 'program': {
			return pinned('program', null);
		}
		case 'area': {
			return pinned('trigger-press', { kind: 'area', input: owner.input });
		}
	}
}

function hoverFocusAtOpen(mode: BrnPopoverMode, owner: BrnPopoverOwner, context: BrnPopoverContext): BrnHoverFocus {
	switch (context.hoverOpenFocus) {
		case 'none': {
			return 'none';
		}
		case 'initial': {
			return mode.kind === 'pinned' || brnOpenedByPointerHover(owner) ? 'taken' : 'none';
		}
	}
}

export function openState(
	owner: BrnPopoverOwner,
	entering: boolean,
	context: BrnPopoverContext,
	patience: BrnPatienceAtOpen,
	closes: number,
): OpenState {
	const mode = modeAtOpen(owner, patience);
	const placedBy = brnPlacedByAtOpen(owner, context);
	return {
		kind: 'open',
		owner,
		closeRequested: null,
		entering: entering ? BRN_ENTERING_OWN : BRN_NOT_ENTERING,
		switchedFrom: null,
		pendingTrigger: null,
		modality: brnModality(context, placedBy),
		hoverFocus: hoverFocusAtOpen(mode, owner, context),
		mode,
		placedBy,
		tabbingOut: 'no',
		closes,
	};
}

export function pinCommands(
	modality: BrnPopoverModality,
	owner: BrnPopoverOwner,
	source: BrnInputSource | null,
): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = brnLockCommands(modality.scrollLock, source);
	if (modality.modal === true) commands.push({ type: 'show-backdrop', cutout: ownerTrigger(owner) });
	if (modality.focus === 'trapped') commands.push({ type: 'make-outside-inert' });
	return commands;
}

export function unpinCommands(modality: BrnPopoverModality): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = [];
	if (modality.scrollLock !== 'none') commands.push({ type: 'unlock-scroll' });
	if (modality.modal === true) commands.push({ type: 'hide-backdrop' });
	if (modality.focus === 'trapped') commands.push({ type: 'restore-outside' });
	return commands;
}

export function leaveModeCommands(state: OpenState): BrnPopoverCommand[] {
	switch (state.mode.kind) {
		case 'hovering': {
			return [];
		}
		case 'pinned': {
			return unpinCommands(state.modality);
		}
	}
}

function followOrigin(owner: BrnPopoverOwner, context: BrnPopoverContext): BrnPopoverCommand[] {
	return context.ownerRemoved === 'follow-origin' && anchorTrigger(owner) !== null ? [{ type: 'follow-origin' }] : [];
}

export function initialFocus(owner: BrnPopoverOwner): BrnPopoverCommand {
	return {
		type: 'focus',
		target: 'popup-initial',
		when: 'always',
		trigger: ownerTrigger(owner),
		source: ownerSource(owner),
	};
}

export function brnHoldsFocus(state: OpenState): boolean {
	switch (state.mode.kind) {
		case 'pinned': {
			return true;
		}
		case 'hovering': {
			return state.hoverFocus === 'taken';
		}
	}
}

export function openingCommands(
	state: OpenState,
	view: 'mount-view' | 'show-view' | null,
	context: BrnPopoverContext,
): BrnPopoverCommand[] {
	const { owner, mode } = state;
	const commands: BrnPopoverCommand[] = [];
	if (view) {
		commands.push(
			{ type: 'remember-focus' },
			{ type: view },
			{ type: 'start-positioning', anchor: ownerTrigger(owner) },
		);
	}
	commands.push({ type: 'withdraw-owed-focus' }, { type: 'enter-tree' }, ...followOrigin(owner, context));
	if (owner.kind === 'area') commands.push(brnAreaReleaseTimer(owner.releaseDelay));
	switch (mode.kind) {
		case 'hovering': {
			commands.push(...brnPatienceCommands(mode));
			return brnHoldsFocus(state) ? [...commands, initialFocus(owner)] : commands;
		}
		case 'pinned': {
			commands.push(...pinCommands(state.modality, owner, mode.source));
			return [...commands, initialFocus(owner)];
		}
	}
}

function releaseChildren(close: BrnCloseRequest, context: BrnPopoverContext): BrnPopoverCommand[] {
	if (!context.hasChildren) return [];
	const as = close.reason === 'item-press' ? 'parent-item-press' : 'parent-closed';
	const release: BrnParentRelease = close.by.kind === 'prop' ? 'unasked' : 'asked';
	return [{ type: 'release-children', as, release }];
}

export function closeFrom(
	state: OpenState,
	close: BrnDecidedClose,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
): BrnPopoverStep {
	const focus = brnCloseFocusCommands(state.owner, close, context);
	const readsTree = brnFocusReadsTree(close.focus);
	const commands: BrnPopoverCommand[] = [
		...(readsTree ? focus : []),
		{ type: 'leave-tree' },
		{ type: 'cancel-focus-frame' },
		...releaseChildren(close, context),
		...leaveModeCommands(state),
		...(readsTree ? [] : focus),
	];
	return {
		state: {
			kind: 'closing',
			owner: state.owner,
			openRequested: null,
			pressed: null,
			reason: close.reason,
			cause: close.cause,
			by: close.by,
			exit: close.exit,
			placedBy: state.placedBy,
			closes: state.closes,
			allowed: close.allowed,
			pendingOpen: null,
			end: close.end,
		},
		commands,
		...brnAsked(request),
	};
}
