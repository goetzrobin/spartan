import type {
	BrnHoverEndReason,
	BrnHoverReason,
	BrnHoverVia,
	BrnPendingOpen,
	BrnPopoverOwner,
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

export function brnPressGesture(input: BrnPressInput): BrnTriggerGesture {
	return { kind: 'press', input };
}

export function brnByTouch(gesture: BrnTriggerGesture | null): boolean {
	return gesture?.kind === 'press' && gesture.input === 'touch';
}

export function ownerGesture(owner: BrnPopoverOwner): BrnTriggerGesture | null {
	switch (owner.kind) {
		case 'trigger': {
			return owner.gesture;
		}
		case 'program': {
			return null;
		}
		case 'area': {
			return brnPressGesture(owner.input);
		}
	}
}

export function brnAreaOwner(input: BrnPressInput): BrnPopoverOwner {
	return { kind: 'area', trigger: null, input };
}

export function brnPressOwner(trigger: BrnTriggerId, input: BrnPressInput): BrnPopoverOwner {
	return { kind: 'trigger', trigger, gesture: brnPressGesture(input) };
}

export function brnHoverOwner(pending: BrnPendingOpen): BrnPopoverOwner {
	return {
		kind: 'trigger',
		trigger: pending.trigger,
		gesture: { kind: 'hover', via: pending.via, warm: pending.warm },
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
