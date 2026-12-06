import type {
	BrnHoverVia,
	BrnPopoverInput,
	BrnPopoverOwner,
	BrnPressInput,
	BrnTriggerGesture,
	BrnTriggerId,
} from './brn-popover-model';

export function ownerTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	return owner.trigger;
}

function gestureInput(gesture: BrnTriggerGesture): BrnPopoverInput {
	switch (gesture.kind) {
		case 'press': {
			return gesture.input;
		}
		case 'hover': {
			return gesture.via;
		}
	}
}

export function ownerInput(owner: BrnPopoverOwner): BrnPopoverInput | null {
	switch (owner.kind) {
		case 'trigger': {
			return gestureInput(owner.gesture);
		}
		case 'program': {
			return null;
		}
	}
}

function gestureHoverVia(gesture: BrnTriggerGesture): BrnHoverVia | null {
	switch (gesture.kind) {
		case 'press': {
			return null;
		}
		case 'hover': {
			return gesture.via;
		}
	}
}

export function ownerHoverVia(owner: BrnPopoverOwner): BrnHoverVia | null {
	switch (owner.kind) {
		case 'trigger': {
			return gestureHoverVia(owner.gesture);
		}
		case 'program': {
			return null;
		}
	}
}

export function brnPressOwner(trigger: BrnTriggerId, input: BrnPressInput): BrnPopoverOwner {
	return { kind: 'trigger', trigger, gesture: { kind: 'press', input } };
}

export function brnHoverOwner(trigger: BrnTriggerId, via: BrnHoverVia): BrnPopoverOwner {
	return { kind: 'trigger', trigger, gesture: { kind: 'hover', via } };
}

export function brnHoverReason(owner: BrnPopoverOwner): 'trigger-hover' | 'trigger-focus' {
	switch (ownerHoverVia(owner)) {
		case 'focus': {
			return 'trigger-focus';
		}
		case 'hover':
		case null: {
			return 'trigger-hover';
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
			return true;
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

/** The trigger the popup is anchored to: the owner, or the owner that was removed. */
export function anchorTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	return owner.trigger ?? (owner.kind === 'program' ? owner.removed : null);
}
