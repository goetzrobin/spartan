import type { BrnCloseReaction, BrnMs, BrnPressInput, BrnSide, BrnUnhighlightCause } from '@spartan-ng/brain/core';
import type { BrnAimSample, BrnCrossingAim, BrnCrossingMode, BrnHoverCrossing } from './brn-popover-aim';
import type { BrnParentRelease } from './brn-popover-command';
import type { BrnInitialEntry, BrnPopoverEntering } from './brn-popover-entering';
import type { BrnFocusable, BrnPressedControl } from './brn-popover-focus-model';
import type { BrnCloseExit, BrnHoverFocus, BrnPopoverModality, BrnPopoverPlacedBy } from './brn-popover-option-model';
import type { BrnPopoverOwner } from './brn-popover-owner-model';
import type { BrnPinMemory } from './brn-popover-pin-memory';
import type { BrnPopoverInstant } from './brn-popover-press-instant';
import type {
	BrnClosePressReason,
	BrnHoverEndReason,
	BrnPopoverChangeReason,
	BrnPopoverOwnerCloseReason,
	BrnPopoverOwnerOpenReason,
} from './brn-popover-reason-model';
import type { BrnCloseRequest, BrnLastClose, BrnPendingOpen } from './brn-popover-request-model';

declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type BrnTriggerId = Brand<string, 'BrnTriggerId'>;

export type { BrnPressInput };

export type BrnHoverVia = 'hover' | 'focus';

export type BrnPopoverInput = BrnPressInput | BrnHoverVia;

export type BrnPressAction = 'activate' | 'list-navigation' | 'switch';

export type BrnTriggerGesture =
	{ kind: 'press'; input: BrnPressInput; action: BrnPressAction } | { kind: 'hover'; via: BrnHoverVia; warm: boolean };

export type BrnInputSource =
	{ kind: 'trigger'; gesture: BrnTriggerGesture } | { kind: 'area'; input: BrnPressInput } | { kind: 'tab' };

export type BrnHoverSource = { kind: 'trigger'; trigger: BrnTriggerId } | { kind: 'popup' };

export type BrnCloseCause = 'hover-ended' | 'dismissed';

export type BrnCloseEnd = 'closed' | 'suspended';

export type BrnPatienceAtOpen = 'impatient' | 'held';

export type BrnInstantRule = 'press-popup' | 'menubar-popup' | 'hover-popup' | 'none';

export type BrnHoverTimer = 'hover-open' | 'hover-close' | 'patient-click' | 'hover-intent' | 'area-release';

export type BrnReleaseTiming = { kind: 'now' } | { kind: 'after-delay'; closeDelay: BrnMs };

export type BrnHoverPhase = 'impatient' | 'held' | 'patient' | 'crossing' | 'nested' | 'interacted' | 'leaving';

export type BrnHoverPatience = Exclude<BrnHoverPhase, 'crossing' | 'nested' | 'interacted' | 'leaving'>;

export type BrnTriggerTarget =
	{ kind: 'none' } | { kind: 'mounted'; trigger: BrnTriggerId } | { kind: 'unmounted'; trigger: BrnTriggerId };

export type BrnExitTracking = 'tracked' | 'untracked';

export type BrnFocusScope = 'free' | 'trapped';

export type BrnLeavingReturn =
	'following' | 'pinned-by-program' | 'pinned-by-trigger-press' | 'pinned-by-early-click' | 'pinned-by-popup-press';

export type BrnPinReturn = Exclude<BrnLeavingReturn, 'following'>;

export type BrnPressPinReturn = Exclude<BrnPinReturn, 'pinned-by-program'>;

export type BrnPinnedSince = 'trigger-press' | 'early-click' | 'popup-press' | 'program';

export type BrnBehaviorPlacement = 'never' | 'always' | 'unless-opened-by-touch';

export type BrnScrollLock = 'none' | 'immediate' | 'cover-on-touch';

export type BrnModalScrollLock = Exclude<BrnScrollLock, 'none'>;

export type {
	BrnCloseExit,
	BrnFocusRecovery,
	BrnHoverFocus,
	BrnHoverOpenFocus,
	BrnOwnerRemoved,
	BrnPopoverModality,
	BrnPopoverPlacedBy,
	BrnProgramPinRelease,
	BrnScrollBehavior,
	BrnScrollLockTiming,
	BrnTriggerFocused,
} from './brn-popover-option-model';

export type {
	BrnClosePressReason,
	BrnHoverEndReason,
	BrnHoverReason,
	BrnPopoverChangeReason,
	BrnPopoverOwnerCloseReason,
	BrnPopoverOwnerOpenReason,
} from './brn-popover-reason-model';

export type BrnDismissReason = Extract<BrnPopoverChangeReason, 'disabled' | 'sibling-open'>;

export type BrnDismissal = BrnDismissReason | Extract<BrnPopoverChangeReason, 'trigger-focus'>;

export type BrnFocusDestination = { kind: 'trigger'; trigger: BrnTriggerId } | { kind: 'elsewhere' };

export type BrnFocusLeaveElsewhere = 'ends-hover' | 'dismisses';

export type BrnTriggerPress = 'toggles' | BrnCloseReaction;

export type BrnPopoverOpenedBy = 'hover' | 'press' | 'program';

export type BrnGestureRelease = 'pending' | 'consumed';

export type { BrnPopoverOwner } from './brn-popover-owner-model';

export type BrnPopoverMode =
	| { kind: 'hovering'; phase: BrnHoverPatience }
	| BrnCrossingMode
	| { kind: 'hovering'; phase: 'nested' | 'interacted'; patience: BrnHoverPatience }
	| { kind: 'hovering'; phase: 'leaving'; returnsTo: 'following'; endReason: BrnHoverEndReason }
	| ({
			kind: 'hovering';
			phase: 'leaving';
			returnsTo: 'pinned-by-program';
			endReason: BrnHoverEndReason;
	  } & BrnPinMemory)
	| ({ kind: 'hovering'; phase: 'leaving'; returnsTo: BrnPressPinReturn; endReason: 'sibling-open' } & BrnPinMemory)
	| ({ kind: 'pinned'; since: BrnPinnedSince; pendingOpen: BrnPendingOpen | null } & BrnPinMemory);

export type BrnPopoverState =
	| {
			kind: 'closed';
			openRequested: BrnPopoverOwner | null;
			lastClose: BrnLastClose | null;
			lastTrigger: BrnTriggerId | null;
			kept: boolean;
			pendingOpen: BrnPendingOpen | null;
			pressed: BrnPressedControl | null;
			closes: number;
	  }
	| {
			kind: 'open';
			owner: BrnPopoverOwner;
			closeRequested: BrnCloseRequest | null;
			entering: BrnPopoverEntering;
			switchedFrom: BrnTriggerId | null;
			pendingTrigger: BrnTriggerId | null;
			modality: BrnPopoverModality;
			hoverFocus: BrnHoverFocus;
			mode: BrnPopoverMode;
			placedBy: BrnPopoverPlacedBy;
			closes: number;
	  }
	| {
			kind: 'closing';
			owner: BrnPopoverOwner;
			openRequested: BrnPopoverOwner | null;
			pressed: BrnPressedControl | null;
			reason: BrnPopoverChangeReason;
			cause: BrnCloseCause;
			by: BrnCloseRequest['by'];
			exit: BrnCloseExit;
			placedBy: BrnPopoverPlacedBy;
			closes: number;
			allowed: readonly number[];
			pendingOpen: BrnPendingOpen | null;
			end: BrnCloseEnd;
	  }
	| {
			kind: 'suspended';
			lastClose: BrnLastClose | null;
			lastTrigger: BrnTriggerId | null;
			kept: boolean;
			closes: number;
	  }
	| { kind: 'destroyed' };

export type BrnFocusGuard = 'before-trigger' | 'after-trigger' | 'before-popup' | 'after-popup';

export type BrnOutsideTarget = 'page' | 'added';

export type BrnPopoverEvent =
	| { type: 'trigger-press'; trigger: BrnTriggerId; input: BrnPressInput; action: BrnPressAction }
	| { type: 'area-press'; input: BrnPressInput; releaseDelay: BrnMs }
	| { type: 'item-press' }
	| { type: 'parent-item-press' }
	| { type: 'anchor-pressed'; pressed: BrnPressedControl }
	| { type: 'press-released-outside' }
	| { type: 'press-released-inside' }
	| { type: 'outside-press'; pressed: BrnPressedControl; target: BrnOutsideTarget }
	| { type: 'escape-key' }
	| { type: 'close-requested'; cancelable: boolean }
	| { type: 'close-press'; reason: BrnClosePressReason }
	| { type: 'swipe-dismiss' }
	| { type: 'swipe-open'; trigger: BrnTriggerId; input: BrnPressInput }
	| { type: 'focus-out' }
	| { type: 'focus-guard'; guard: BrnFocusGuard }
	| { type: 'scroll' }
	| { type: 'window-resize' }
	| { type: 'trigger-focus' }
	| { type: 'trigger-removed'; trigger: BrnTriggerId }
	| { type: 'trigger-disabled'; trigger: BrnTriggerId }
	| { type: 'owner-gone'; trigger: BrnTriggerId }
	| { type: 'origin-removed' }
	| { type: 'trigger-renamed'; from: BrnTriggerId; to: BrnTriggerId }
	| { type: 'trigger-recycled'; trigger: BrnTriggerId; kept: boolean }
	| { type: 'payload-changed'; trigger: BrnTriggerId }
	| { type: 'program-open'; trigger: BrnTriggerId | null }
	| { type: 'program-close' }
	| { type: 'owner-open'; reason: BrnPopoverOwnerOpenReason; trigger: BrnTriggerId | null }
	| { type: 'owner-close'; reason: BrnPopoverOwnerCloseReason }
	| { type: 'open-input'; open: boolean }
	| { type: 'open-input-initial'; open: boolean; entry: BrnInitialEntry }
	| { type: 'suspended-input'; suspended: boolean; open: boolean | null }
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
	| { type: 'popup-opener-press' }
	| ({ type: 'hover-cross' } & BrnHoverCrossing)
	| { type: 'hover-nested'; from: BrnHoverSource }
	| { type: 'hover-aim'; zone: BrnCrossingAim; side: BrnSide; sample: BrnAimSample }
	| ({ type: 'hover-leave'; closeDelay: BrnMs; from: BrnHoverSource } & (
			{ via: 'hover' } | { via: 'focus'; to: BrnFocusDestination }
	  ))
	| { type: 'timer-elapsed'; timer: BrnHoverTimer; trigger: BrnTriggerId | null }
	| { type: 'dismiss'; reason: BrnDismissReason }
	| { type: 'parent-released'; timing: BrnReleaseTiming; release: BrnParentRelease }
	| { type: 'trigger-unhighlighted'; trigger: BrnTriggerId; timing: BrnReleaseTiming; cause: BrnUnhighlightCause }
	| { type: 'trigger-abandoned'; trigger: BrnTriggerId; closeDelay: BrnMs }
	| { type: 'popup-tab'; backward: boolean }
	| { type: 'program-unmount' }
	| { type: 'content-removed' }
	| { type: 'content-replaced' }
	| { type: 'portal-registered' }
	| { type: 'created-open' }
	| { type: 'parts-settled'; trigger: BrnTriggerId | null }
	| { type: 'parts-settled-entering'; trigger: BrnTriggerId | null; instant: BrnPopoverInstant | null }
	| { type: 'keep-mounted-input'; keep: boolean }
	| { type: 'behavior-keep-changed'; keep: boolean }
	| { type: 'behavior-placement-changed'; owned: boolean }
	| { type: 'positioned' }
	| { type: 'popup-focus-lost'; lastTabbable: BrnFocusable | null }
	| { type: 'destroyed' };

export type BrnPopoverOutsideEvent = Extract<
	BrnPopoverEvent,
	{
		type:
			| 'trigger-press'
			| 'area-press'
			| 'close-press'
			| 'swipe-dismiss'
			| 'swipe-open'
			| 'item-press'
			| 'parent-item-press'
			| 'anchor-pressed'
			| 'popup-press'
			| 'focus-guard'
			| 'hover-enter'
			| 'hover-move'
			| 'hover-leave'
			| 'program-open'
			| 'program-close'
			| 'owner-open'
			| 'owner-close'
			| 'trigger-unhighlighted'
			| 'trigger-abandoned'
			| 'popup-tab'
			| 'window-resize'
			| 'trigger-focus'
			| 'behavior-keep-changed'
			| 'behavior-placement-changed'
			| 'press-released-outside'
			| 'press-released-inside';
	}
>;

export type { BrnHoverExitCommand, BrnPopoverCommand } from './brn-popover-command';

export type { BrnPopoverChange, BrnPopoverContext, BrnPopoverRefusal, BrnPopoverStep } from './brn-popover-step-model';

export { isBrnTriggerId, toBrnTriggerId } from './brn-popover-step-model';

export type { BrnCloseFocus, BrnFocusRing, BrnFocusTarget, BrnFocusWhen } from './brn-popover-focus-model';

export type {
	BrnCloseBy,
	BrnCloseRequest,
	BrnLastClose,
	BrnPendingOpen,
	BrnRequestedExit,
} from './brn-popover-request-model';
