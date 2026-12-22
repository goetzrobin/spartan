import type { BrnCloseBy, BrnPopoverContext, BrnPopoverOwner, BrnTriggerGesture } from './brn-popover-model';
import { anchorTrigger, ownerTrigger, programOwner } from './brn-popover-owner';
import type { BrnCloseByNoOwner } from './brn-popover-request-model';

function keptGesture(owner: BrnPopoverOwner, gesture: BrnTriggerGesture): BrnPopoverOwner | null {
	switch (gesture.kind) {
		case 'hover': {
			return owner;
		}
		case 'press': {
			return null;
		}
	}
}

function keptHover(owner: BrnPopoverOwner): BrnPopoverOwner | null {
	switch (owner.kind) {
		case 'trigger': {
			return keptGesture(owner, owner.gesture);
		}
		case 'program':
		case 'area': {
			return null;
		}
	}
}

export function brnPropReopen(by: BrnCloseBy): BrnPopoverOwner | null {
	switch (by.kind) {
		case 'request': {
			return null;
		}
		case 'prop': {
			return by.keeps === null ? null : keptHover(by.keeps);
		}
	}
}

export function brnWithoutKeptOwner(by: BrnCloseBy): BrnCloseByNoOwner {
	switch (by.kind) {
		case 'request': {
			return by;
		}
		case 'prop': {
			return { kind: 'prop', keeps: null };
		}
	}
}

export function brnOwnerInPlace(owner: BrnPopoverOwner, context: BrnPopoverContext): BrnPopoverOwner {
	const { triggerId, triggerPress } = context;
	const anchor = anchorTrigger(owner);
	if (triggerId === null && anchor !== null && triggerPress.has(anchor)) return programOwner(anchor, anchor);
	return programOwner(triggerId, ownerTrigger(owner));
}
