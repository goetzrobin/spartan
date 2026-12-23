import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';

const BRN_INLINE_REFUSES: readonly BrnPopoverChangeReason[] = [
	'trigger-press',
	'trigger-hover',
	'trigger-focus',
	'escape-key',
	'outside-press',
	'focus-out',
];

export function brnNavigationMenuRefusesClose(floats: boolean): readonly BrnPopoverChangeReason[] {
	return floats ? [] : BRN_INLINE_REFUSES;
}
