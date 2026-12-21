import type { BrnCloseBy, BrnHoverVia, BrnPopoverEvent, BrnPopoverOwner, BrnPopoverState } from './brn-popover-model';
import { BRN_BY_REQUEST } from './brn-popover-owner';
import { renameOwner } from './brn-popover-rename';
import { ownerTrigger } from './brn-popover-steps';

type Suspension = Extract<BrnCloseBy, { kind: 'suspension' }>;

function heldByHover(owner: BrnPopoverOwner, via: BrnHoverVia): boolean {
	switch (owner.kind) {
		case 'trigger': {
			return owner.gesture.kind === 'hover' && owner.gesture.via === via;
		}
		case 'program':
		case 'area': {
			return false;
		}
	}
}

function ended(by: Suspension, ends: boolean): BrnCloseBy {
	return ends ? BRN_BY_REQUEST : by;
}

function keptAfter(by: Suspension, event: BrnPopoverEvent): BrnCloseBy {
	const owner = ownerTrigger(by.keeps);
	switch (event.type) {
		case 'trigger-renamed': {
			return { ...by, keeps: renameOwner(by.keeps, event.from, event.to) };
		}
		case 'trigger-removed':
		case 'trigger-disabled': {
			return ended(by, event.trigger === owner);
		}
		case 'trigger-recycled': {
			return ended(by, event.trigger === owner && !event.kept);
		}
		case 'hover-cross': {
			return ended(by, heldByHover(by.keeps, 'hover'));
		}
		case 'hover-leave': {
			return ended(by, heldByHover(by.keeps, event.via));
		}
		case 'trigger-id-input': {
			return BRN_BY_REQUEST;
		}
		case 'open-input': {
			return ended(by, !event.open);
		}
		case 'trigger-press':
		case 'area-press':
		case 'item-press':
		case 'parent-item-press':
		case 'anchor-pressed':
		case 'press-released-outside':
		case 'press-released-inside':
		case 'outside-press':
		case 'escape-key':
		case 'close-requested':
		case 'close-press':
		case 'swipe-dismiss':
		case 'swipe-open':
		case 'focus-out':
		case 'focus-guard':
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus':
		case 'owner-gone':
		case 'origin-removed':
		case 'payload-changed':
		case 'program-open':
		case 'program-close':
		case 'owner-open':
		case 'owner-close':
		case 'open-input-initial':
		case 'suspended-input':
		case 'trigger-mounted':
		case 'hold':
		case 'enter-started':
		case 'enter-finished':
		case 'exit-finished':
		case 'close-parts-changed':
		case 'hover-enter':
		case 'hover-move':
		case 'popup-press':
		case 'popup-opener-press':
		case 'hover-aim':
		case 'timer-elapsed':
		case 'dismiss':
		case 'parent-released':
		case 'trigger-unhighlighted':
		case 'trigger-abandoned':
		case 'popup-tab':
		case 'program-unmount':
		case 'content-removed':
		case 'content-replaced':
		case 'portal-registered':
		case 'created-open':
		case 'parts-settled':
		case 'parts-settled-entering':
		case 'keep-mounted-input':
		case 'behavior-keep-changed':
		case 'behavior-placement-changed':
		case 'positioned':
		case 'popup-focus-lost':
		case 'destroyed': {
			return by;
		}
	}
}

function closedBy(by: BrnCloseBy, event: BrnPopoverEvent): BrnCloseBy {
	switch (by.kind) {
		case 'request':
		case 'prop': {
			return by;
		}
		case 'suspension': {
			return keptAfter(by, event);
		}
	}
}

export function brnSuspendedOwnerKept(state: BrnPopoverState, event: BrnPopoverEvent): BrnPopoverState {
	switch (state.kind) {
		case 'closing': {
			return { ...state, by: closedBy(state.by, event) };
		}
		case 'suspended': {
			const last = state.lastClose;
			return last === null ? state : { ...state, lastClose: { ...last, by: closedBy(last.by, event) } };
		}
		case 'open':
		case 'closed':
		case 'destroyed': {
			return state;
		}
	}
}
