import type { BrnCloseBy, BrnPopoverOwner, BrnTriggerGesture } from './brn-popover-model';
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
