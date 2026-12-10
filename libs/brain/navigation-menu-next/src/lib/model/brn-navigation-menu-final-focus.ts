import type { BrnPopoverReason } from '@spartan-ng/brain/popover-next';

const BRN_NAVIGATION_MENU_KEEPS_FOCUS: Readonly<Record<BrnPopoverReason, boolean>> = {
	'trigger-hover': true,
	'trigger-focus': true,
	'outside-press': true,
	'focus-out': true,
	'trigger-press': false,
	'escape-key': false,
	'close-press': false,
	'item-press': false,
	'imperative-action': false,
	disabled: false,
	'sibling-opened': false,
	none: false,
	scroll: false,
	'cancel-open': false,
};

export const BRN_NAVIGATION_MENU_FINAL_FOCUS_BLOCKED_BY: readonly BrnPopoverReason[] = (
	Object.keys(BRN_NAVIGATION_MENU_KEEPS_FOCUS) as BrnPopoverReason[]
).filter((reason) => BRN_NAVIGATION_MENU_KEEPS_FOCUS[reason]);
