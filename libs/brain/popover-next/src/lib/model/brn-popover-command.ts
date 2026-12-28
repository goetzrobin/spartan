import type { BrnMs, BrnPoint } from '@spartan-ng/brain/core';
import type { BrnCloseType } from './brn-popover-close-type';
import type {
	BrnFocusRing,
	BrnPopupFocusNow,
	BrnPressedControl,
	BrnPressedControlFocus,
	BrnRecoveredFocus,
	BrnTargetFocus,
} from './brn-popover-focus-model';
import type {
	BrnHoverSource,
	BrnHoverTimer,
	BrnNestedOrigin,
	BrnPopoverChangeReason,
	BrnPopoverEvent,
	BrnPopoverOpenedBy,
	BrnScrollLockTiming,
	BrnTriggerId,
} from './brn-popover-model';
import type { BrnPopoverOwnerChange } from './brn-popover-owner-change';
import type { BrnPopoverChange } from './brn-popover-step-model';

export type BrnParentRelease = 'asked' | 'unasked';

export type BrnClosedCause = 'owner-removed' | 'other';

export type BrnChildRelease = 'parent-closed' | 'parent-item-press';

export type BrnBubbledEvent = Extract<BrnPopoverEvent, { type: 'escape-key' | 'item-press' | 'popup-tab' }>;

export interface BrnFinalFocusMove {
	reason: BrnPopoverChangeReason;
	closeType: BrnCloseType;
	trigger: BrnTriggerId | null;
	ring: BrnFocusRing;
}

export type BrnPopoverCommand =
	| { type: 'remember-focus' }
	| { type: 'remember-pressed'; pressed: BrnPressedControl }
	| { type: 'mount-view' }
	| { type: 'show-view' }
	| { type: 'hide-view' }
	| { type: 'unmount-view' }
	| { type: 'remount-view' }
	| ({ type: 'focus' } & BrnTargetFocus)
	| ({ type: 'focus' } & BrnPressedControlFocus)
	| ({ type: 'focus' } & BrnPopupFocusNow)
	| ({ type: 'focus' } & BrnRecoveredFocus)
	| ({ type: 'focus-final' } & BrnFinalFocusMove)
	| ({ type: 'focus-final-after-press' } & BrnFinalFocusMove)
	| { type: 'lock-scroll'; when: BrnScrollLockTiming }
	| { type: 'unlock-scroll' }
	| { type: 'show-backdrop'; cutout: BrnTriggerId | null }
	| { type: 'hide-backdrop' }
	| { type: 'make-outside-inert' }
	| { type: 'restore-outside' }
	| { type: 'start-positioning'; anchor: BrnTriggerId | null }
	| { type: 'stop-positioning' }
	| { type: 'withdraw-owed-focus' }
	| { type: 'enter-tree' }
	| { type: 'leave-tree' }
	| { type: 'cancel-focus-frame' }
	| { type: 'release-children'; as: BrnChildRelease; release: BrnParentRelease }
	| { type: 'bubble'; event: BrnBubbledEvent }
	| { type: 'follow-origin' }
	| { type: 'emit-change-complete'; open: boolean }
	| { type: 'complete-after-render'; open: boolean }
	| { type: 'withdraw-report' }
	| { type: 'report-after-render'; change: BrnPopoverChange; close: number }
	| { type: 'start-timer'; timer: BrnHoverTimer; ms: number; trigger: BrnTriggerId | null }
	| { type: 'cancel-timer'; timer: BrnHoverTimer }
	| { type: 'track-hover-exit'; closeDelay: BrnMs; from: BrnHoverSource; exit: BrnPoint }
	| { type: 'track-nested-exit'; from: BrnNestedOrigin }
	| { type: 'track-nested-return' }
	| { type: 'stop-nested-return' }
	| { type: 'stop-hover-exit-tracking' }
	| { type: 'announce-mounted' }
	| { type: 'announce-opened'; by: BrnPopoverOpenedBy }
	| { type: 'announce-closed'; reason: BrnPopoverChangeReason; cause: BrnClosedCause }
	| { type: 'announce-hidden' }
	| { type: 'announce-positioned' }
	| { type: 'owner-changed'; change: BrnPopoverOwnerChange }
	| { type: 'payload-changed'; trigger: BrnTriggerId };

export type BrnHoverExitCommand = Extract<
	BrnPopoverCommand,
	| { type: 'track-hover-exit' }
	| { type: 'track-nested-exit' }
	| { type: 'stop-hover-exit-tracking' }
	| { type: 'track-nested-return' }
	| { type: 'stop-nested-return' }
>;
