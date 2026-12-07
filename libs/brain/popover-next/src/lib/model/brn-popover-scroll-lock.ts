import type { BrnPopoverCommand, BrnPopoverContext, BrnPopoverInput, BrnScrollLock } from './brn-popover-model';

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

export function brnLockCommands(scroll: BrnScrollLock, input: BrnPopoverInput | null): BrnPopoverCommand[] {
	switch (scroll) {
		case 'none': {
			return [];
		}
		case 'immediate': {
			return [{ type: 'lock-scroll', when: 'immediate' }];
		}
		case 'cover-on-touch': {
			return [{ type: 'lock-scroll', when: input === 'touch' ? 'when-covering' : 'immediate' }];
		}
	}
}
