import type {
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverPlacedBy,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnByTouch, ownerSource } from './brn-popover-owner';
import { brnRelockCommands, brnScrollLock } from './brn-popover-scroll-lock';

export function brnPlacedByAtOpen(owner: BrnPopoverOwner, context: BrnPopoverContext): BrnPopoverPlacedBy {
	switch (context.behaviorOwnsPlacement) {
		case 'never': {
			return 'engine';
		}
		case 'always': {
			return 'behavior';
		}
		case 'unless-opened-by-touch': {
			return brnByTouch(ownerSource(owner)) ? 'engine' : 'behavior';
		}
	}
}

export type BrnPlacementEvent = Extract<BrnPopoverEvent, { type: 'behavior-placement-changed' | 'positioned' }>;

export function brnPopoverPlacedBy(state: BrnPopoverState): BrnPopoverPlacedBy {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return state.placedBy;
		}
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return 'engine';
		}
	}
}

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function placementChangedWhileOpen(
	state: OpenState,
	placedBy: BrnPopoverPlacedBy,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const scrollLock = brnScrollLock(context, placedBy);
	const next: OpenState = { ...state, placedBy, modality: { ...state.modality, scrollLock } };
	switch (state.mode.kind) {
		case 'hovering': {
			return { state: next, commands: [], request: null };
		}
		case 'pinned': {
			const commands = brnRelockCommands(state.modality.scrollLock, scrollLock, ownerSource(state.owner));
			return { state: next, commands, request: null };
		}
	}
}

function positioned(state: Extract<BrnPopoverState, { kind: 'open' | 'closing' }>): BrnPopoverStep {
	switch (state.placedBy) {
		case 'engine': {
			return { state, commands: [], request: null };
		}
		case 'behavior': {
			return { state, commands: [{ type: 'announce-positioned' }], request: null };
		}
	}
}

function placementWhileOpen(state: OpenState, event: BrnPlacementEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'behavior-placement-changed': {
			return placementChangedWhileOpen(state, event.owned ? 'behavior' : 'engine', context);
		}
		case 'positioned': {
			return positioned(state);
		}
	}
}

function placementWhileClosing(
	state: Extract<BrnPopoverState, { kind: 'closing' }>,
	event: BrnPlacementEvent,
): BrnPopoverStep {
	switch (event.type) {
		case 'behavior-placement-changed': {
			return { state: { ...state, placedBy: event.owned ? 'behavior' : 'engine' }, commands: [], request: null };
		}
		case 'positioned': {
			return positioned(state);
		}
	}
}

export function brnPlacementStep(
	state: BrnPopoverState,
	event: BrnPlacementEvent,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.kind) {
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return { state, commands: [], request: null };
		}
		case 'open': {
			return placementWhileOpen(state, event, context);
		}
		case 'closing': {
			return placementWhileClosing(state, event);
		}
	}
}
