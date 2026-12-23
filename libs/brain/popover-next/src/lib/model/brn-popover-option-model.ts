import type { BrnCloseReaction } from '@spartan-ng/brain/core';
import type { BrnFocusScope, BrnScrollLock } from './brn-popover-model';
import type { BrnPopoverContext } from './brn-popover-step-model';

export type BrnCloseExit = 'unmount' | 'hold';

export type BrnFocusRecovery = 'popup' | 'tabbable';

export type BrnHoverOpenFocus = 'none' | 'initial';

export type BrnHoverFocus = 'none' | 'taken';

export type BrnPopoverPlacedBy = 'engine' | 'behavior';

export type BrnScrollBehavior = 'reposition' | 'block' | 'close';

export type BrnScrollLockTiming = 'immediate' | 'when-covering';

export type BrnOwnerRemoved = 'keep' | 'close' | 'follow-origin';

export type BrnTriggerFocused = BrnCloseReaction;

export type BrnProgramPinRelease = 'owner-leave' | 'any-leave';

export interface BrnPopoverModality {
	focus: BrnFocusScope;
	modal: BrnPopoverContext['modal'];
	scrollLock: BrnScrollLock;
}
