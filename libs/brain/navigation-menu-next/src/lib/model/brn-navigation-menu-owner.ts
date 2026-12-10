import type { BrnPopoverOwnerChange, BrnTriggerId } from '@spartan-ng/brain/popover-next';

export function brnNavigationMenuShownTrigger(change: BrnPopoverOwnerChange): BrnTriggerId | null {
	switch (change.kind) {
		case 'moved':
		case 'renamed': {
			return change.to;
		}
		case 'unowned-open':
		case 'closing':
		case 'closed': {
			return null;
		}
	}
}
