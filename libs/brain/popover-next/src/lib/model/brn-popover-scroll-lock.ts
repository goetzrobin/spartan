import type { BrnInputSource, BrnPopoverCommand, BrnPopoverContext, BrnScrollLock } from './brn-popover-model';
import { brnByTouch } from './brn-popover-owner';

export function brnScrollLock(context: BrnPopoverContext): BrnScrollLock {
	switch (context.scrollBehavior) {
		case 'block': {
			return 'immediate';
		}
		case 'reposition':
		case 'close': {
			return context.modal === true ? context.modalScrollLock : 'none';
		}
	}
}

export function brnLockCommands(scroll: BrnScrollLock, source: BrnInputSource | null): BrnPopoverCommand[] {
	switch (scroll) {
		case 'none': {
			return [];
		}
		case 'immediate': {
			return [{ type: 'lock-scroll', when: 'immediate' }];
		}
		case 'cover-on-touch': {
			return [{ type: 'lock-scroll', when: brnByTouch(source) ? 'when-covering' : 'immediate' }];
		}
	}
}

export const BRN_COVERING_GUTTER_PX = 20;

export function brnCoversViewport(popupWidth: number, viewportWidth: number): boolean {
	return viewportWidth > 0 && popupWidth > 0 && popupWidth >= viewportWidth - BRN_COVERING_GUTTER_PX;
}
