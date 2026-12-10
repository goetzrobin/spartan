import type { BrnMs, BrnPointerType } from '@spartan-ng/brain/core';
import type { BrnAimPoint, BrnAimSample, BrnCrossingAim, BrnCrossingMode } from './brn-popover-aim';
import type { BrnPopoverOwnerChange } from './brn-popover-owner-change';

declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type BrnTriggerId = Brand<string, 'BrnTriggerId'>;

export type BrnPressInput = BrnPointerType | 'keyboard';

export type BrnHoverVia = 'hover' | 'focus';

export type BrnPopoverInput = BrnPressInput | BrnHoverVia;

export type BrnTriggerGesture =
	{ kind: 'press'; input: BrnPressInput } | { kind: 'hover'; via: BrnHoverVia; warm: boolean };

export type BrnInputSource =
	{ kind: 'trigger'; gesture: BrnTriggerGesture } | { kind: 'area'; input: BrnPressInput } | { kind: 'tab' };

export type BrnHoverSource = { kind: 'trigger'; trigger: BrnTriggerId } | { kind: 'popup' };

export type BrnCloseCause = 'hover-ended' | 'dismissed';

export type BrnCloseBy = { kind: 'request'; press: BrnPressInput | null } | { kind: 'prop'; keeps: BrnPopoverOwner };

export interface BrnLastClose {
	reason: BrnPopoverReason;
	by: BrnCloseBy;
}

export type BrnPatienceAtOpen = 'impatient' | 'held';

export type BrnInstantRule = 'press-popup' | 'hover-popup' | 'none';

export type BrnHoverTimer = 'hover-open' | 'hover-close' | 'patient-click' | 'hover-intent';

export type BrnProgramPinRelease = 'owner-leave' | 'any-leave';

export type BrnPopupPress = 'pins' | 'keeps-hover';

export type BrnReleaseTiming = { kind: 'now' } | { kind: 'after-delay'; closeDelay: BrnMs };

export type BrnHoverPhase = 'impatient' | 'held' | 'patient' | 'crossing' | 'leaving';

export type BrnHoverPatience = Exclude<BrnHoverPhase, 'crossing' | 'leaving'>;

export type BrnHoverExitCommand = Extract<
	BrnPopoverCommand,
	{ type: 'track-hover-exit' } | { type: 'stop-hover-exit-tracking' }
>;

export type BrnTriggerTarget =
	{ kind: 'none' } | { kind: 'mounted'; trigger: BrnTriggerId } | { kind: 'unmounted'; trigger: BrnTriggerId };

export interface BrnFocusable {
	focus(): void;
}

export type BrnOutsidePressed = { kind: 'control'; element: BrnFocusable } | { kind: 'none' };

export type BrnExitTracking = 'tracked' | 'untracked';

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

export type BrnOwnerRemoved = 'keep' | 'close' | 'follow-origin';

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
	| { kind: 'hovering'; phase: BrnHoverPatience }
	| BrnCrossingMode
	| { kind: 'hovering'; phase: 'leaving'; returnsTo: BrnLeavingReturn; endReason: BrnHoverEndReason }
	| { kind: 'pinned'; since: BrnPinnedSince; pendingOpen: BrnPendingOpen | null; exit: BrnExitTracking };

export type BrnPopoverState =
	| {
			kind: 'closed';
			openRequested: BrnPopoverOwner | null;
			lastClose: BrnLastClose | null;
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
			pendingTrigger: BrnTriggerId | null;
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
			by: BrnCloseBy;
			exit: BrnCloseExit;
			closes: number;
			allowed: readonly number[];
			pendingOpen: BrnPendingOpen | null;
	  }
	| { kind: 'destroyed' };

export interface BrnCloseRequest {
	reason: BrnPopoverReason;
	focus: BrnCloseFocus;
	cause: BrnCloseCause;
	by: BrnCloseBy;
	exit: BrnCloseExit;
	allowed: readonly number[];
}

export type BrnFocusGuard = 'before-trigger' | 'after-trigger' | 'before-popup' | 'after-popup';

export type BrnPopoverEvent =
	| { type: 'trigger-press'; trigger: BrnTriggerId; input: BrnPressInput }
	| { type: 'area-press'; input: BrnPressInput }
	| { type: 'item-press' }
	| { type: 'press-released-outside' }
	| { type: 'outside-press'; pressed: BrnOutsidePressed }
	| { type: 'escape-key' }
	| { type: 'close-press' }
	| { type: 'focus-out' }
	| { type: 'focus-guard'; guard: BrnFocusGuard }
	| { type: 'scroll' }
	| { type: 'trigger-removed'; trigger: BrnTriggerId }
	| { type: 'trigger-disabled'; trigger: BrnTriggerId }
	| { type: 'owner-gone'; trigger: BrnTriggerId }
	| { type: 'origin-removed' }
	| { type: 'trigger-renamed'; from: BrnTriggerId; to: BrnTriggerId }
	| { type: 'trigger-recycled'; trigger: BrnTriggerId; kept: boolean }
	| { type: 'payload-changed'; trigger: BrnTriggerId }
	| { type: 'program-open'; trigger: BrnTriggerId | null }
	| { type: 'program-close' }
	| { type: 'open-input'; open: boolean }
	| { type: 'trigger-id-input'; target: BrnTriggerTarget }
	| { type: 'trigger-mounted'; trigger: BrnTriggerId }
	| { type: 'hold'; close: number }
	| { type: 'enter-started' }
	| { type: 'enter-finished' }
	| { type: 'exit-finished' }
	| { type: 'close-parts-changed' }
	| { type: 'hover-enter'; trigger: BrnTriggerId; delay: number; via: BrnHoverVia; warm: boolean }
	| { type: 'hover-move'; trigger: BrnTriggerId; delay: number }
	| { type: 'popup-press' }
	| { type: 'hover-cross'; closeDelay: BrnMs; from: BrnHoverSource; exit: BrnAimPoint }
	| { type: 'hover-aim'; zone: BrnCrossingAim; sample: BrnAimSample }
	| ({ type: 'hover-leave'; closeDelay: number; from: BrnHoverSource } & (
			{ via: 'hover' } | { via: 'focus'; to: BrnFocusDestination }
	  ))
	| { type: 'timer-elapsed'; timer: BrnHoverTimer; trigger: BrnTriggerId | null }
	| { type: 'dismiss'; reason: BrnDismissReason }
	| { type: 'parent-released'; timing: BrnReleaseTiming }
	| { type: 'program-unmount' }
	| { type: 'content-removed' }
	| { type: 'content-replaced' }
	| { type: 'portal-registered' }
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

type BrnPopupFocus = 'popup-initial' | 'popup-first' | 'popup-last';

type BrnTriggerFocus = 'trigger' | 'after-trigger' | 'before-trigger';

export type BrnFocusTarget = BrnPopupFocus | BrnTriggerFocus | 'before-open';

export interface BrnPressedControlFocus {
	target: 'pressed-control';
	control: BrnFocusable;
}

export type BrnCloseFocus = BrnFocusTarget | BrnPressedControlFocus | 'final' | null;

export type BrnPopoverCommand =
	| { type: 'remember-focus' }
	| { type: 'mount-view' }
	| { type: 'show-view' }
	| { type: 'hide-view' }
	| { type: 'unmount-view' }
	| { type: 'remount-view' }
	| { type: 'focus'; target: BrnFocusTarget; trigger: BrnTriggerId | null; source: BrnInputSource | null }
	| ({ type: 'focus' } & BrnPressedControlFocus)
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
	| { type: 'follow-origin' }
	| { type: 'emit-change-complete'; open: boolean }
	| { type: 'start-timer'; timer: BrnHoverTimer; ms: number; trigger: BrnTriggerId | null }
	| { type: 'cancel-timer'; timer: BrnHoverTimer }
	| { type: 'track-hover-exit'; closeDelay: BrnMs; from: BrnHoverSource; exit: BrnAimPoint }
	| { type: 'stop-hover-exit-tracking' }
	| { type: 'announce-opened'; by: BrnPopoverOpenedBy }
	| { type: 'announce-closed' }
	| { type: 'announce-hidden' }
	| { type: 'owner-changed'; change: BrnPopoverOwnerChange }
	| { type: 'payload-changed'; trigger: BrnTriggerId };

export type { BrnPopoverChange, BrnPopoverContext, BrnPopoverRefusal, BrnPopoverStep } from './brn-popover-step-model';

export { isBrnTriggerId, toBrnTriggerId } from './brn-popover-step-model';
