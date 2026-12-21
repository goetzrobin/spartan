import { requestClose } from './brn-popover-close-request';
import type {
	BrnPendingOpen,
	BrnPopoverContext,
	BrnPopoverMode,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import { brnWithoutRequestFrom } from './brn-popover-owner';
import { ownerTrigger, programOwner, unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function renamed(id: BrnTriggerId | null, from: BrnTriggerId, to: BrnTriggerId): BrnTriggerId | null {
	return id === from ? to : id;
}

export function renameOwner(owner: BrnPopoverOwner, from: BrnTriggerId, to: BrnTriggerId): BrnPopoverOwner {
	switch (owner.kind) {
		case 'trigger': {
			return owner.trigger === from ? { ...owner, trigger: to } : owner;
		}
		case 'program': {
			return {
				...owner,
				trigger: renamed(owner.trigger, from, to),
				fallback: renamed(owner.fallback, from, to),
				removed: renamed(owner.removed, from, to),
			};
		}
		case 'area': {
			return owner;
		}
	}
}

function renameRequest(owner: BrnPopoverOwner | null, from: BrnTriggerId, to: BrnTriggerId): BrnPopoverOwner | null {
	return owner === null ? null : renameOwner(owner, from, to);
}

function renamePending(pending: BrnPendingOpen | null, from: BrnTriggerId, to: BrnTriggerId): BrnPendingOpen | null {
	if (pending?.trigger !== from) return pending;
	return { ...pending, trigger: to };
}

function renameMode(mode: BrnPopoverMode, from: BrnTriggerId, to: BrnTriggerId): BrnPopoverMode {
	switch (mode.kind) {
		case 'hovering': {
			return mode;
		}
		case 'pinned': {
			return { ...mode, pendingOpen: renamePending(mode.pendingOpen, from, to) };
		}
	}
}

function renamedOwner(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	switch (context.triggerRenamed) {
		case 'close': {
			return requestClose(state, 'none', 'final', context);
		}
		case 'follow': {
			return unchanged(state);
		}
	}
}

export function brnRenameTrigger(
	state: BrnPopoverState,
	from: BrnTriggerId,
	to: BrnTriggerId,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.kind) {
		case 'closed': {
			return unchanged({
				...state,
				openRequested: renameRequest(state.openRequested, from, to),
				lastTrigger: renamed(state.lastTrigger, from, to),
				pendingOpen: renamePending(state.pendingOpen, from, to),
			});
		}
		case 'open': {
			const owned = ownerTrigger(state.owner) === from;
			const next: OpenState = {
				...state,
				owner: renameOwner(state.owner, from, to),
				switchedFrom: renamed(state.switchedFrom, from, to),
				mode: renameMode(state.mode, from, to),
			};
			return owned ? renamedOwner(next, context) : unchanged(next);
		}
		case 'closing': {
			return unchanged({
				...state,
				owner: renameOwner(state.owner, from, to),
				openRequested: renameRequest(state.openRequested, from, to),
				pendingOpen: renamePending(state.pendingOpen, from, to),
			});
		}
		case 'suspended': {
			return unchanged({ ...state, lastTrigger: renamed(state.lastTrigger, from, to) });
		}
		case 'destroyed': {
			return unchanged(state);
		}
	}
}

/** A reused element now shows another row: keep the row's id if it is still there, else act as removed. */
export function brnRecycleTrigger(
	state: BrnPopoverState,
	trigger: BrnTriggerId,
	kept: boolean,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return unchanged(kept ? state : brnWithoutRequestFrom(state, trigger));
		}
		case 'open': {
			if (ownerTrigger(state.owner) !== trigger) return unchanged(state);
			if (context.triggerRenamed === 'close') return requestClose(state, 'none', 'final', context);
			return unchanged(kept ? state : { ...state, owner: programOwner(null, null, trigger) });
		}
		case 'suspended':
		case 'destroyed': {
			return unchanged(state);
		}
	}
}

export function brnPayloadChanged(state: BrnPopoverState, trigger: BrnTriggerId): BrnPopoverStep {
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'suspended':
		case 'destroyed': {
			return unchanged(state);
		}
		case 'open': {
			if (ownerTrigger(state.owner) !== trigger) return unchanged(state);
			return { state, commands: [{ type: 'payload-changed', trigger }], request: null };
		}
	}
}
