import type { BrnMs, BrnPointerType } from '@spartan-ng/brain/core';

declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type BrnTriggerId = Brand<string, 'BrnTriggerId'>;

export type BrnPressInput = BrnPointerType | 'keyboard';

export type BrnHoverVia = 'hover' | 'focus';

export type BrnPopoverInput = BrnPressInput | BrnHoverVia;

export type BrnTriggerGesture =
	{ kind: 'press'; input: BrnPressInput } | { kind: 'hover'; via: BrnHoverVia; warm: boolean };

export type BrnHoverSource = { kind: 'trigger'; trigger: BrnTriggerId } | { kind: 'popup' };

export type BrnCloseCause = 'hover-ended' | 'dismissed';

export type BrnHoverTimer = 'hover-open' | 'hover-close' | 'patient-click';

export type BrnProgramPinRelease = 'owner-leave' | 'any-leave';

export type BrnReleaseTiming = { kind: 'now' } | { kind: 'after-delay'; closeDelay: BrnMs };

export type BrnHoverPhase = 'impatient' | 'patient' | 'leaving';

export type BrnFocusScope = 'free' | 'trapped';

export type BrnLeavingReturn = 'following' | 'pinned-by-program';

export type BrnPinnedSince = 'trigger-press' | 'early-click' | 'popup-press' | 'program';

export interface BrnPendingOpen {
	trigger: BrnTriggerId;
	via: BrnHoverVia;
	warm: boolean;
}

export type BrnCloseExit = 'unmount' | 'hold';

export type BrnScrollBehavior = 'reposition' | 'block' | 'close';

export type BrnScrollLock = 'none' | 'immediate' | 'cover-on-touch';

export type BrnScrollLockTiming = 'immediate' | 'when-covering';

export interface BrnPopoverModality {
	focus: BrnFocusScope;
	blocksPage: boolean;
	scrollLock: BrnScrollLock;
}

export type BrnPopoverReason =
	| 'trigger-press'
	| 'trigger-hover'
	| 'trigger-focus'
	| 'outside-press'
	| 'escape-key'
	| 'close-press'
	| 'focus-out'
	| 'imperative-action'
	| 'disabled'
	| 'sibling-opened'
	| 'none'
	| 'scroll'
	| 'cancel-open'
	| 'item-press';

export type BrnHoverReason = Extract<BrnPopoverReason, 'trigger-hover' | 'trigger-focus'>;

export type BrnHoverEndReason = BrnHoverReason | Extract<BrnPopoverReason, 'none'>;

export type BrnDismissReason = Extract<BrnPopoverReason, 'disabled' | 'sibling-opened'>;

export type BrnDismissal = BrnDismissReason | Extract<BrnPopoverReason, 'trigger-focus'>;

export type BrnFocusDestination = { kind: 'trigger'; trigger: BrnTriggerId } | { kind: 'elsewhere' };

export type BrnFocusLeaveElsewhere = 'ends-hover' | 'dismisses';

export type BrnTriggerPress = 'toggles' | 'closes' | 'ignored';

export type BrnOwnerRemoved = 'keep' | 'close';

export type BrnPopoverOpenedBy = 'hover' | 'press' | 'program';

export type BrnPopoverOwner =
	| { kind: 'trigger'; trigger: BrnTriggerId; gesture: BrnTriggerGesture }
	| {
			kind: 'program';
			trigger: BrnTriggerId | null;
			fallback: BrnTriggerId | null;
			/** The owning trigger was removed. The popup stays anchored to a new element with this id. */
			removed: BrnTriggerId | null;
	  }
	| { kind: 'area'; trigger: null; input: BrnPressInput };

export type BrnPopoverMode =
	| { kind: 'hovering'; phase: Exclude<BrnHoverPhase, 'leaving'> }
	| { kind: 'hovering'; phase: 'leaving'; returnsTo: BrnLeavingReturn; endReason: BrnHoverEndReason }
	| { kind: 'pinned'; since: BrnPinnedSince; pendingOpen: BrnPendingOpen | null };

export type BrnPopoverState =
	| {
			kind: 'closed';
			openRequested: BrnPopoverOwner | null;
			lastReason: BrnPopoverReason | null;
			lastTrigger: BrnTriggerId | null;
			kept: boolean;
			pendingOpen: BrnPendingOpen | null;
			closes: number;
	  }
	| {
			kind: 'open';
			owner: BrnPopoverOwner;
			closeRequested: BrnCloseRequest | null;
			entering: boolean;
			switchedFrom: BrnTriggerId | null;
			modality: BrnPopoverModality;
			mode: BrnPopoverMode;
			closes: number;
	  }
	| {
			kind: 'closing';
			owner: BrnPopoverOwner;
			openRequested: BrnPopoverOwner | null;
			reason: BrnPopoverReason;
			cause: BrnCloseCause;
			exit: BrnCloseExit;
			closes: number;
			allowed: readonly number[];
			pendingOpen: BrnPendingOpen | null;
	  }
	| { kind: 'destroyed' };

export interface BrnCloseRequest {
	reason: BrnPopoverReason;
	focus: BrnFocusTarget | 'final' | null;
	cause: BrnCloseCause;
	exit: BrnCloseExit;
	allowed: readonly number[];
}

export type BrnFocusGuard = 'before-trigger' | 'after-trigger' | 'before-popup' | 'after-popup';

export type BrnPopoverEvent =
	| { type: 'trigger-press'; trigger: BrnTriggerId; input: BrnPressInput }
	| { type: 'area-press'; input: BrnPressInput }
	| { type: 'item-press' }
	| { type: 'press-released-outside' }
	| { type: 'outside-press'; onFocusable: boolean }
	| { type: 'escape-key' }
	| { type: 'close-press' }
	| { type: 'focus-out' }
	| { type: 'focus-guard'; guard: BrnFocusGuard }
	| { type: 'scroll' }
	| { type: 'trigger-removed'; trigger: BrnTriggerId }
	| { type: 'trigger-disabled'; trigger: BrnTriggerId }
	| { type: 'owner-gone'; trigger: BrnTriggerId }
	| { type: 'trigger-renamed'; from: BrnTriggerId; to: BrnTriggerId }
	| { type: 'trigger-recycled'; trigger: BrnTriggerId; kept: boolean }
	| { type: 'payload-changed'; trigger: BrnTriggerId }
	| { type: 'program-open'; trigger: BrnTriggerId | null }
	| { type: 'program-close' }
	| { type: 'open-input'; open: boolean }
	| { type: 'trigger-id-input'; trigger: BrnTriggerId | null }
	| { type: 'hold'; close: number }
	| { type: 'enter-started' }
	| { type: 'enter-finished' }
	| { type: 'exit-finished' }
	| { type: 'close-parts-changed' }
	| { type: 'hover-enter'; trigger: BrnTriggerId; delay: number; via: BrnHoverVia; warm: boolean }
	| { type: 'hover-move'; trigger: BrnTriggerId; delay: number }
	| { type: 'popup-press' }
	| ({ type: 'hover-leave'; closeDelay: number; from: BrnHoverSource } & (
			{ via: 'hover' } | { via: 'focus'; to: BrnFocusDestination }
	  ))
	| { type: 'timer-elapsed'; timer: BrnHoverTimer; trigger: BrnTriggerId | null }
	| { type: 'dismiss'; reason: BrnDismissReason }
	| { type: 'parent-released'; timing: BrnReleaseTiming }
	| { type: 'program-unmount' }
	| { type: 'content-removed' }
	| { type: 'content-replaced' }
	| { type: 'created-open' }
	| { type: 'parts-settled'; trigger: BrnTriggerId | null }
	| { type: 'keep-mounted-input'; keep: boolean }
	| { type: 'destroyed' };

export type BrnPopoverOutsideEvent = Extract<
	BrnPopoverEvent,
	{
		type:
			| 'trigger-press'
			| 'close-press'
			| 'popup-press'
			| 'focus-guard'
			| 'hover-enter'
			| 'hover-move'
			| 'hover-leave'
			| 'program-open'
			| 'program-close';
	}
>;

export type BrnFocusTarget =
	'popup-initial' | 'popup-first' | 'popup-last' | 'trigger' | 'before-open' | 'after-trigger' | 'before-trigger';

export type BrnPopoverCommand =
	| { type: 'mount-view' }
	| { type: 'show-view' }
	| { type: 'hide-view' }
	| { type: 'unmount-view' }
	| { type: 'remount-view' }
	| { type: 'focus'; target: BrnFocusTarget; trigger: BrnTriggerId | null; input: BrnPopoverInput | null }
	| { type: 'focus-final'; reason: BrnPopoverReason; trigger: BrnTriggerId | null }
	| { type: 'lock-scroll'; when: BrnScrollLockTiming }
	| { type: 'unlock-scroll' }
	| { type: 'show-backdrop'; cutout: BrnTriggerId | null }
	| { type: 'hide-backdrop' }
	| { type: 'make-outside-inert' }
	| { type: 'restore-outside' }
	| { type: 'start-positioning'; anchor: BrnTriggerId | null }
	| { type: 'stop-positioning' }
	| { type: 'enter-tree' }
	| { type: 'leave-tree' }
	| { type: 'emit-change-complete'; open: boolean }
	| { type: 'start-timer'; timer: BrnHoverTimer; ms: number; trigger: BrnTriggerId | null }
	| { type: 'cancel-timer'; timer: BrnHoverTimer }
	| { type: 'announce-opened'; by: BrnPopoverOpenedBy }
	| { type: 'announce-closed' }
	| { type: 'announce-hidden' }
	| { type: 'owner-changed'; change: BrnPopoverOwnerChange }
	| { type: 'payload-changed'; trigger: BrnTriggerId };

export type BrnInstantRule = 'press-popup' | 'hover-popup';

export type BrnPopoverOwnerChange =
	| { readonly kind: 'moved'; readonly from: BrnTriggerId | null; readonly to: BrnTriggerId }
	| { readonly kind: 'renamed'; readonly from: BrnTriggerId; readonly to: BrnTriggerId }
	| { readonly kind: 'unowned-open' }
	| { readonly kind: 'closing' }
	| { readonly kind: 'closed' };

export interface BrnPopoverChange {
	open: boolean;
	reason: BrnPopoverReason;
	trigger: BrnTriggerId | null;
}

export interface BrnPopoverContext {
	controlled: boolean;
	triggerId: BrnTriggerId | null;
	triggerRenamed: 'follow' | 'close';
	modal: boolean | 'trap-focus';
	closePart: boolean;
	keepMounted: boolean;
	scrollBehavior: BrnScrollBehavior;
	disabledTriggers: ReadonlySet<BrnTriggerId>;
	triggerPress: ReadonlyMap<BrnTriggerId, BrnTriggerPress>;
	unlistedTriggerPress: BrnTriggerPress;
	focusLeaveElsewhere: BrnFocusLeaveElsewhere;
	ownerRemoved: BrnOwnerRemoved;
	announces: boolean;
	finalFocus: 'trigger' | 'custom' | 'none';
	closeOnEscape: boolean;
	closeOnOutsidePress: boolean;
	closeOnFocusOut: boolean;
	programPinReleasedBy: BrnProgramPinRelease;
}

export type BrnPopoverStep =
	| { state: BrnPopoverState; commands: readonly BrnPopoverCommand[]; request: null }
	| {
			state: BrnPopoverState;
			commands: readonly BrnPopoverCommand[];
			request: BrnPopoverChange;
			refused: BrnPopoverRefusal;
	  };

export type BrnPopoverRefusal =
	{ kind: 'unchanged' } | { kind: 'step'; state: BrnPopoverState; commands: readonly BrnPopoverCommand[] };

export function isBrnTriggerId(value: string): value is BrnTriggerId {
	return value.length > 0 && !/\s/.test(value);
}

export function toBrnTriggerId(value: string): BrnTriggerId {
	if (!isBrnTriggerId(value)) {
		throw new Error(`BrnPopover: trigger id "${value}" must be non-empty and contain no whitespace.`);
	}
	return value;
}
