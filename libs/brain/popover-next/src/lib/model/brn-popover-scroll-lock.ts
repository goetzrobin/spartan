import type { BrnPopoverCommand, BrnPopoverContext, BrnScrollLock, BrnTriggerGesture } from './brn-popover-model';
import { brnByTouch } from './brn-popover-owner';

export function brnScrollLock(context: BrnPopoverContext): BrnScrollLock {
	switch (context.scrollBehavior) {
		case 'block': {
			return 'immediate';
		}
		case 'reposition':
		case 'close': {
			return context.modal === true ? 'cover-on-touch' : 'none';
		}
	}
}

export function brnLockCommands(scroll: BrnScrollLock, gesture: BrnTriggerGesture | null): BrnPopoverCommand[] {
	switch (scroll) {
		case 'none': {
			return [];
		}
		case 'immediate': {
			return [{ type: 'lock-scroll', when: 'immediate' }];
		}
		case 'cover-on-touch': {
			return [{ type: 'lock-scroll', when: brnByTouch(gesture) ? 'when-covering' : 'immediate' }];
		}
	}
}
