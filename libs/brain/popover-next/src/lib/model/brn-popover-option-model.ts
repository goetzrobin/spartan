export type BrnCloseExit = 'unmount' | 'hold';

export type BrnPopoverPlacedBy = 'engine' | 'behavior';

export type BrnBehaviorPlacement = 'never' | 'always' | 'unless-opened-by-touch';

export type BrnScrollBehavior = 'reposition' | 'block' | 'close';

export type BrnScrollLock = 'none' | 'immediate' | 'cover-on-touch';

export type BrnModalScrollLock = Exclude<BrnScrollLock, 'none'>;

export type BrnScrollLockTiming = 'immediate' | 'when-covering';
