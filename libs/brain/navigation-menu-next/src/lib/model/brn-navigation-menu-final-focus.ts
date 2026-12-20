import type { BrnPopoverChangeReason, BrnPopoverFinalFocus } from '@spartan-ng/brain/popover-next';

type BrnNavigationMenuCloseFocus = 'keeps' | 'returns';

const BRN_NAVIGATION_MENU_CLOSE_FOCUS: Readonly<Record<BrnPopoverChangeReason, BrnNavigationMenuCloseFocus>> = {
	'trigger-hover': 'keeps',
	'trigger-focus': 'keeps',
	'outside-press': 'keeps',
	'focus-out': 'keeps',
	'trigger-press': 'returns',
	'escape-key': 'returns',
	'close-watcher': 'returns',
	'close-press': 'returns',
	swipe: 'returns',
	'item-press': 'returns',
	'imperative-action': 'returns',
	disabled: 'returns',
	'sibling-open': 'returns',
	none: 'returns',
	scroll: 'returns',
	'window-resize': 'returns',
	'cancel-open': 'returns',
	'input-change': 'returns',
	'input-press': 'returns',
	'input-clear': 'returns',
	'list-navigation': 'returns',
};

function isReason(key: string): key is BrnPopoverChangeReason {
	return Object.hasOwn(BRN_NAVIGATION_MENU_CLOSE_FOCUS, key);
}

export const BRN_NAVIGATION_MENU_FINAL_FOCUS: BrnPopoverFinalFocus = {
	kind: 'trigger',
	when: 'lost',
	blockedBy: Object.keys(BRN_NAVIGATION_MENU_CLOSE_FOCUS)
		.filter(isReason)
		.filter((reason) => BRN_NAVIGATION_MENU_CLOSE_FOCUS[reason] === 'keeps'),
};
