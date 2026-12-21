export type BrnPopoverChangeReason =
	| 'trigger-press'
	| 'trigger-hover'
	| 'trigger-focus'
	| 'outside-press'
	| 'escape-key'
	| 'close-press'
	| 'swipe'
	| 'focus-out'
	| 'imperative-action'
	| 'disabled'
	| 'sibling-open'
	| 'none'
	| 'scroll'
	| 'window-resize'
	| 'cancel-open'
	| 'item-press'
	| 'input-change'
	| 'input-press'
	| 'input-clear'
	| 'list-navigation'
	| 'close-watcher';

export type BrnPopoverOwnerOpenReason = Extract<
	BrnPopoverChangeReason,
	'input-change' | 'input-press' | 'list-navigation'
>;

export type BrnPopoverOwnerCloseReason = Extract<BrnPopoverChangeReason, 'input-clear' | 'none'>;

export type BrnHoverReason = Extract<BrnPopoverChangeReason, 'trigger-hover' | 'trigger-focus'>;

export type BrnHoverEndReason = BrnHoverReason | Extract<BrnPopoverChangeReason, 'none' | 'sibling-open'>;

export type BrnClosePressReason = Extract<BrnPopoverChangeReason, 'close-press' | 'list-navigation' | 'item-press'>;
