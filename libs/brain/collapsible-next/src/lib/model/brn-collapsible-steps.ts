import type {
	BrnCollapsibleContext,
	BrnCollapsibleEvent,
	BrnCollapsibleState,
	BrnCollapsibleStep,
} from './brn-collapsible-model';
import {
	brnCollapsibleContentChanged,
	brnCollapsibleNaturalMeasured,
	brnCollapsiblePanelMeasured,
	brnCollapsiblePanelMissing,
	brnCollapsibleWaitEnded,
	brnCollapsibleWaitInterrupted,
} from './brn-collapsible-motion';
import {
	brnCollapsibleMountDue,
	brnCollapsiblePresenceReconciled,
	brnCollapsibleUnmountDue,
} from './brn-collapsible-moves';
import {
	brnCollapsibleAnimationSuppressed,
	brnCollapsiblePanelAttached,
	brnCollapsiblePanelDetached,
	brnCollapsiblePanelInputChanged,
	brnCollapsiblePresenceAttached,
	brnCollapsiblePresenceDetached,
	brnCollapsiblePresenceInputChanged,
} from './brn-collapsible-parts';
import {
	brnCollapsibleChangeAnnounced,
	brnCollapsibleChangeCancelled,
	brnCollapsibleInitialized,
	brnCollapsibleMatchFound,
	brnCollapsibleMoved,
	brnCollapsibleToggled,
} from './brn-collapsible-requests';

function stepped<P, R, S>(
	state: BrnCollapsibleState<P, R, S>,
	event: BrnCollapsibleEvent<P, R, S>,
	context: BrnCollapsibleContext,
): BrnCollapsibleStep<P, R, S> {
	if (state.kind === 'destroyed') return { state, commands: [] };
	switch (event.type) {
		case 'initialized': {
			return brnCollapsibleInitialized(state, event.expanded);
		}
		case 'expanded-input-changed': {
			return event.expanded === undefined ? { state, commands: [] } : brnCollapsibleMoved(state, event.expanded);
		}
		case 'trigger-pressed': {
			return brnCollapsibleToggled(state, 'trigger-press', event.source, event.triggerDisabled, context);
		}
		case 'program-toggle': {
			return brnCollapsibleToggled(state, 'none', event.source, false, context);
		}
		case 'trigger-toggle': {
			return brnCollapsibleToggled(state, 'none', event.source, event.triggerDisabled, context);
		}
		case 'match-found': {
			return brnCollapsibleMatchFound(state, event.panel, event.source, context);
		}
		case 'change-cancelled': {
			return brnCollapsibleChangeCancelled(state, event.proposal, context);
		}
		case 'change-announced': {
			return brnCollapsibleChangeAnnounced(state, event.proposal, context);
		}
		case 'panel-attached': {
			return brnCollapsiblePanelAttached(state, event.panel, event.id, event.hiddenUntilFound);
		}
		case 'panel-input-changed': {
			return brnCollapsiblePanelInputChanged(state, event.panel, event.id, event.hiddenUntilFound);
		}
		case 'panel-detached': {
			return brnCollapsiblePanelDetached(state, event.panel);
		}
		case 'animation-suppressed': {
			return brnCollapsibleAnimationSuppressed(state, event.panel, event.restore);
		}
		case 'presence-attached': {
			return brnCollapsiblePresenceAttached(state, event.presence, event.keepMounted);
		}
		case 'presence-input-changed': {
			return brnCollapsiblePresenceInputChanged(state, event.presence, event.keepMounted);
		}
		case 'presence-detached': {
			return brnCollapsiblePresenceDetached(state, event.presence);
		}
		case 'mount-due': {
			return brnCollapsibleMountDue(state, event.presence);
		}
		case 'unmount-due': {
			return brnCollapsibleUnmountDue(state, event.presence);
		}
		case 'panel-measured': {
			return brnCollapsiblePanelMeasured(state, event.panel, event.change, event.measurement);
		}
		case 'panel-missing': {
			return brnCollapsiblePanelMissing(state, event.change);
		}
		case 'wait-ended': {
			return brnCollapsibleWaitEnded(state, event.wait);
		}
		case 'wait-interrupted': {
			return brnCollapsibleWaitInterrupted(state, event.wait);
		}
		case 'content-changed': {
			return brnCollapsibleContentChanged(state, event.panel);
		}
		case 'natural-measured': {
			return brnCollapsibleNaturalMeasured(state, event.panel, event.size);
		}
		case 'natural-unavailable': {
			return { state, commands: [] };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
	}
}

export function nextBrnCollapsibleState<P, R, S>(
	state: BrnCollapsibleState<P, R, S>,
	event: BrnCollapsibleEvent<P, R, S>,
	context: BrnCollapsibleContext,
): BrnCollapsibleStep<P, R, S> {
	return brnCollapsiblePresenceReconciled(stepped(state, event, context));
}
