import type {
	BrnPopoverContext,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import { ownerTrigger, programOwner, requestClose, unchanged } from './brn-popover-steps';

function renamed(id: BrnTriggerId | null, from: BrnTriggerId, to: BrnTriggerId): BrnTriggerId | null {
	return id === from ? to : id;
}

function renameOwner(owner: BrnPopoverOwner, from: BrnTriggerId, to: BrnTriggerId): BrnPopoverOwner {
	if (owner.kind === 'trigger') return owner.trigger === from ? { ...owner, trigger: to } : owner;
	return {
		...owner,
		trigger: renamed(owner.trigger, from, to),
		fallback: renamed(owner.fallback, from, to),
		removed: renamed(owner.removed, from, to),
	};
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
				lastTrigger: renamed(state.lastTrigger, from, to),
				hoverPending: renamed(state.hoverPending, from, to),
			});
		}
		case 'open': {
			const owned = ownerTrigger(state.owner) === from;
			const next = {
				...state,
				owner: renameOwner(state.owner, from, to),
				switchedFrom: renamed(state.switchedFrom, from, to),
				hoverPending: renamed(state.hoverPending, from, to),
			};
			return owned && context.triggerRenamed === 'close'
				? requestClose(next, 'none', 'final', context)
				: unchanged(next);
		}
		case 'closing': {
			return unchanged({
				...state,
				owner: renameOwner(state.owner, from, to),
				hoverPending: renamed(state.hoverPending, from, to),
			});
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
	if (state.kind !== 'open' || ownerTrigger(state.owner) !== trigger) return unchanged(state);
	if (context.triggerRenamed === 'close') return requestClose(state, 'none', 'final', context);
	return unchanged(kept ? state : { ...state, owner: programOwner(null, null, trigger) });
}
