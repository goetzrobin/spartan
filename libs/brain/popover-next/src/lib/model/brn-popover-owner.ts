import type { BrnMs } from '@spartan-ng/brain/core/pure';
import type {
	BrnCloseBy,
	BrnHoverEndReason,
	BrnHoverReason,
	BrnHoverVia,
	BrnInputSource,
	BrnPendingOpen,
	BrnPopoverChangeReason,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPressAction,
	BrnPressInput,
	BrnTriggerGesture,
	BrnTriggerId,
} from './brn-popover-model';

export function ownerTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	return owner.trigger;
}

export function brnWithoutRequest<State extends { readonly openRequested: BrnPopoverOwner | null }>(
	state: State,
): State {
	return state.openRequested === null ? state : { ...state, openRequested: null };
}

export function brnWithoutRequestFrom<State extends { readonly openRequested: BrnPopoverOwner | null }>(
	state: State,
	trigger: BrnTriggerId,
): State {
	if (state.openRequested === null || ownerTrigger(state.openRequested) !== trigger) return state;
	return brnWithoutRequest(state);
}

export function brnPressGesture(input: BrnPressInput, action: BrnPressAction): BrnTriggerGesture {
	return { kind: 'press', input, action };
}

export const BRN_BY_REQUEST: BrnCloseBy = { kind: 'request', press: null };

export function brnPressSource(input: BrnPressInput, action: BrnPressAction): BrnInputSource {
	return { kind: 'trigger', gesture: brnPressGesture(input, action) };
}

function pressByTouch(input: BrnPressInput): boolean {
	switch (input) {
		case 'touch': {
			return true;
		}
		case 'mouse':
		case 'pen':
		case 'keyboard': {
			return false;
		}
	}
}

function gestureByTouch(gesture: BrnTriggerGesture): boolean {
	switch (gesture.kind) {
		case 'press': {
			return pressByTouch(gesture.input);
		}
		case 'hover': {
			return false;
		}
	}
}

export function brnByTouch(source: BrnInputSource | null): boolean {
	if (source === null) return false;
	switch (source.kind) {
		case 'trigger': {
			return gestureByTouch(source.gesture);
		}
		case 'area': {
			return pressByTouch(source.input);
		}
		case 'tab': {
			return false;
		}
	}
}

export function ownerSource(owner: BrnPopoverOwner): BrnInputSource | null {
	switch (owner.kind) {
		case 'trigger': {
			return { kind: 'trigger', gesture: owner.gesture };
		}
		case 'program': {
			return null;
		}
		case 'area': {
			return { kind: 'area', input: owner.input };
		}
	}
}

export function brnAreaOwner(press: { readonly input: BrnPressInput; readonly releaseDelay: BrnMs }): BrnPopoverOwner {
	return { kind: 'area', trigger: null, input: press.input, release: 'waiting', releaseDelay: press.releaseDelay };
}

export function brnPressOwner(trigger: BrnTriggerId, input: BrnPressInput, action: BrnPressAction): BrnPopoverOwner {
	return { kind: 'trigger', trigger, gesture: brnPressGesture(input, action), release: 'consumed' };
}

export function brnHoverOwner(pending: BrnPendingOpen): BrnPopoverOwner {
	return {
		kind: 'trigger',
		trigger: pending.trigger,
		gesture: { kind: 'hover', via: pending.via, warm: pending.warm },
		release: pending.via === 'hover' ? 'pending' : 'consumed',
	};
}

export function brnHoverReason(via: BrnHoverVia): BrnHoverReason {
	switch (via) {
		case 'hover': {
			return 'trigger-hover';
		}
		case 'focus': {
			return 'trigger-focus';
		}
	}
}

function gestureHoverEndReason(gesture: BrnTriggerGesture): BrnHoverEndReason {
	switch (gesture.kind) {
		case 'hover': {
			return brnHoverReason(gesture.via);
		}
		case 'press': {
			return 'none';
		}
	}
}

export function brnHoverEndReason(owner: BrnPopoverOwner): BrnHoverEndReason {
	switch (owner.kind) {
		case 'trigger': {
			return gestureHoverEndReason(owner.gesture);
		}
		case 'program':
		case 'area': {
			return 'none';
		}
	}
}

function pressHandsOver(input: BrnPressInput): boolean {
	switch (input) {
		case 'touch': {
			return false;
		}
		case 'mouse':
		case 'pen':
		case 'keyboard': {
			return true;
		}
	}
}

export function brnHandsOverOnHover(owner: BrnPopoverOwner): boolean {
	switch (owner.kind) {
		case 'program': {
			return anchorTrigger(owner) !== null;
		}
		case 'area': {
			return false;
		}
		case 'trigger': {
			switch (owner.gesture.kind) {
				case 'hover': {
					return true;
				}
				case 'press': {
					return pressHandsOver(owner.gesture.input);
				}
			}
		}
	}
}

export function programOwner(
	trigger: BrnTriggerId | null,
	fallback: BrnTriggerId | null,
	removed: BrnTriggerId | null = null,
): BrnPopoverOwner {
	return { kind: 'program', trigger, fallback, removed };
}

export function brnSettledOwner(requested: BrnPopoverOwner, trigger: BrnTriggerId | null): BrnPopoverOwner {
	switch (requested.kind) {
		case 'program': {
			return requested.trigger === null ? { ...requested, trigger } : requested;
		}
		case 'trigger':
		case 'area': {
			return requested;
		}
	}
}

export function anchorTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	switch (owner.kind) {
		case 'trigger': {
			return owner.trigger;
		}
		case 'program': {
			return owner.trigger ?? owner.removed;
		}
		case 'area': {
			return null;
		}
	}
}

export function brnLastTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	switch (owner.kind) {
		case 'trigger': {
			return owner.trigger;
		}
		case 'program': {
			return owner.trigger ?? owner.fallback;
		}
		case 'area': {
			return null;
		}
	}
}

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
		case 'prop':
		case 'suspension': {
			return keptHover(by.keeps);
		}
	}
}

export function brnForgetSuspended(by: BrnCloseBy): BrnCloseBy {
	switch (by.kind) {
		case 'request':
		case 'prop': {
			return by;
		}
		case 'suspension': {
			return BRN_BY_REQUEST;
		}
	}
}

export interface BrnProgramRequest {
	readonly trigger: BrnTriggerId | null;
	readonly reason: BrnPopoverChangeReason;
}

export function brnProgramRequest(
	event: Extract<BrnPopoverEvent, { type: 'program-open' | 'owner-open' }>,
): BrnProgramRequest {
	switch (event.type) {
		case 'program-open': {
			return { trigger: event.trigger, reason: 'imperative-action' };
		}
		case 'owner-open': {
			return { trigger: null, reason: event.reason };
		}
	}
}
