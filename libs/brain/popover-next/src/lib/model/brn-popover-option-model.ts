import type { BrnCloseReaction } from '@spartan-ng/brain/core';

export type BrnCloseExit = 'unmount' | 'hold';

export type BrnFocusRecovery = 'popup' | 'tabbable';

export type BrnHoverOpenFocus = 'none' | 'initial';

export type BrnPopoverPlacedBy = 'engine' | 'behavior';

export type BrnScrollBehavior = 'reposition' | 'block' | 'close';

export type BrnScrollLockTiming = 'immediate' | 'when-covering';

export type BrnOwnerRemoved = 'keep' | 'close' | 'follow-origin';

export type BrnTriggerFocused = BrnCloseReaction;

export type BrnProgramPinRelease = 'owner-leave' | 'any-leave';
