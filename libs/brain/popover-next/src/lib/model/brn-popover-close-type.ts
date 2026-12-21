import type { BrnPressInput } from '@spartan-ng/brain/core/pure';
import type { BrnFocusRing } from './brn-popover-focus-model';
import type { BrnCloseBy } from './brn-popover-model';
import type { BrnPopoverChangeReason } from './brn-popover-reason-model';

export type BrnCloseType = BrnPressInput | null;

function reasonCloseType(reason: BrnPopoverChangeReason): BrnCloseType {
	switch (reason) {
		case 'escape-key':
		case 'focus-out':
		case 'list-navigation': {
			return 'keyboard';
		}
		case 'trigger-press':
		case 'trigger-hover':
		case 'trigger-focus':
		case 'outside-press':
		case 'close-press':
		case 'swipe':
		case 'imperative-action':
		case 'disabled':
		case 'sibling-open':
		case 'none':
		case 'scroll':
		case 'window-resize':
		case 'cancel-open':
		case 'item-press':
		case 'close-watcher':
		case 'input-change':
		case 'input-press':
		case 'input-clear': {
			return null;
		}
	}
}

export function brnFocusRing(closeType: BrnCloseType): BrnFocusRing {
	return closeType === 'keyboard' ? 'shown' : 'browser';
}

export function brnCloseType(reason: BrnPopoverChangeReason, by: BrnCloseBy): BrnCloseType {
	return by.kind === 'request' && by.press !== null ? by.press : reasonCloseType(reason);
}
