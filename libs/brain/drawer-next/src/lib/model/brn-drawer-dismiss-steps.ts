import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerStep } from './brn-drawer-model';
import {
	choose,
	dismissedFrom,
	relisted,
	remeasured,
	requested,
	reselected,
	rest,
	snapChange,
	unchanged,
	type Dismissed,
	type Dismissing,
} from './brn-drawer-step-helpers';

function answer(state: Dismissing, accepted: boolean, context: BrnDrawerContext): BrnDrawerStep {
	if (accepted) {
		return dismissedFrom(state, context);
	}
	if (context.snapPoints.length === 0) {
		return { state: rest(state), commands: [] };
	}
	return {
		state: rest(state, choose(state.snap, state.restore, context)),
		commands: [snapChange(state.restore, 'swipe')],
	};
}

export function dismissing(state: Dismissing, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'snap-point-input': {
			return reselected(state, event, context);
		}
		case 'snap-points-input': {
			return relisted(state, context);
		}
		case 'swipe-close-answered': {
			return answer(state, event.accepted, context);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'closed': {
			return dismissedFrom(state, context);
		}
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'opened':
		case 'hidden': {
			return unchanged(state);
		}
	}
}

export function dismissed(state: Dismissed, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'snap-point-input': {
			return reselected(state, event, context);
		}
		case 'snap-points-input': {
			return relisted(state, context);
		}
		case 'snap-point-requested': {
			return requested(state, event.value, context);
		}
		case 'opened':
		case 'hidden': {
			return { state: rest(state), commands: [] };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'closed': {
			return unchanged(state);
		}
	}
}
