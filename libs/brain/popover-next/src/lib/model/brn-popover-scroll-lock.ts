import type {
	BrnInputSource,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverPlacedBy,
	BrnScrollLock,
} from './brn-popover-model';
import { brnByTouch } from './brn-popover-owner';

export function brnScrollLock(context: BrnPopoverContext, placedBy: BrnPopoverPlacedBy): BrnScrollLock {
	switch (context.scrollBehavior) {
		case 'block': {
			return 'immediate';
		}
		case 'reposition':
		case 'close': {
			return context.modal === true || placedBy === 'behavior' ? context.modalScrollLock : 'none';
		}
	}
}

export function brnRelockCommands(
	from: BrnScrollLock,
	to: BrnScrollLock,
	source: BrnInputSource | null,
): BrnPopoverCommand[] {
	if (from === to) return [];
	return [...(from === 'none' ? [] : [{ type: 'unlock-scroll' } as const]), ...brnLockCommands(to, source)];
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
