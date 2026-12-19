import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';
import type {
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerPointerSample,
	BrnDrawerStep,
	BrnDrawerSwipeCloseAnswer,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import {
	dismissedFrom,
	nestedAbsent,
	nestedPresent,
	popupUnmounted,
	press,
	relisted,
	remeasured,
	requested,
	reselected,
	rest,
	restored,
	touchListened,
	touchUnlistened,
	unchanged,
	type Awaiting,
	type Dismissed,
	type Dismissing,
	type Tracking,
} from './brn-drawer-step-helpers';

function answer(state: Dismissing, answered: BrnDrawerSwipeCloseAnswer, context: BrnDrawerContext): BrnDrawerStep {
	switch (answered) {
		case 'closing': {
			return dismissedFrom(state, context, 'swipe');
		}
		case 'refused': {
			return restored(state, context);
		}
		case 'waiting': {
			return { state: { ...state, kind: 'awaiting-close' }, commands: [{ type: 'wait-open-input-frame' }] };
		}
	}
}

function frameEnded(
	state: Awaiting,
	outcome: BrnTimeOutcomes['after-frame'],
	context: BrnDrawerContext,
): BrnDrawerStep {
	switch (outcome) {
		case 'completed':
		case 'refused': {
			return restored(state, context);
		}
	}
}

function pressedAfterRestore(
	state: Awaiting,
	source: BrnDrawerSwipeSource,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerContext,
	kind: Tracking['kind'],
): BrnDrawerStep {
	const back = restored(state, context);
	if (back.state.kind === 'destroyed') {
		return back;
	}
	const pressed = press(back.state, source, pointer, context, kind);
	return { state: pressed.state, commands: [...back.commands, ...pressed.commands] };
}

function frameAbandoned(step: BrnDrawerStep): BrnDrawerStep {
	return { state: step.state, commands: [{ type: 'cancel-open-input-frame' }, ...step.commands] };
}

export function awaiting(state: Awaiting, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'popup-unmounted': {
			return popupUnmounted(state);
		}
		case 'nested-drawer-present': {
			return nestedPresent(state);
		}
		case 'nested-drawer-absent': {
			return nestedAbsent(state);
		}
		case 'snap-point-input': {
			return reselected(state, event);
		}
		case 'snap-points-input': {
			return relisted(state);
		}
		case 'snap-point-requested': {
			return frameAbandoned(requested(rest(state), event.value));
		}
		case 'swipe-pressed': {
			return frameAbandoned(pressedAfterRestore(state, event.source, event.pointer, context, 'pressed'));
		}
		case 'swipe-attributed': {
			return frameAbandoned(pressedAfterRestore(state, event.source, event.pointer, context, 'swiping'));
		}
		case 'closed': {
			return touchUnlistened(frameAbandoned(dismissedFrom(state, context, event.reason)));
		}
		case 'open-input-frame-ended': {
			return frameEnded(state, event.outcome, context);
		}
		case 'opened': {
			return touchListened(frameAbandoned(restored(state, context)));
		}
		case 'hidden': {
			return frameAbandoned(restored(state, context));
		}
		case 'destroyed': {
			return touchUnlistened(frameAbandoned({ state: { kind: 'destroyed' }, commands: [] }));
		}
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-unclaimed':
		case 'swipe-moved-other-button':
		case 'swipe-close-answered': {
			return unchanged(state);
		}
	}
}

export function dismissing(state: Dismissing, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'popup-unmounted': {
			return popupUnmounted(state);
		}
		case 'nested-drawer-present': {
			return nestedPresent(state);
		}
		case 'nested-drawer-absent': {
			return nestedAbsent(state);
		}
		case 'snap-point-input': {
			return reselected(state, event);
		}
		case 'snap-points-input': {
			return relisted(state);
		}
		case 'swipe-close-answered': {
			return answer(state, event.answer, context);
		}
		case 'destroyed': {
			return touchUnlistened({ state: { kind: 'destroyed' }, commands: [] });
		}
		case 'closed': {
			return touchUnlistened(dismissedFrom(state, context, event.reason));
		}
		case 'opened': {
			return touchListened(unchanged(state));
		}
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-attributed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-unclaimed':
		case 'swipe-moved-other-button':
		case 'open-input-frame-ended':
		case 'hidden': {
			return unchanged(state);
		}
	}
}

export function dismissed(state: Dismissed, event: BrnDrawerEvent): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'popup-unmounted': {
			return popupUnmounted(state);
		}
		case 'nested-drawer-present': {
			return nestedPresent(state);
		}
		case 'nested-drawer-absent': {
			return nestedAbsent(state);
		}
		case 'snap-point-input': {
			return reselected(state, event);
		}
		case 'snap-points-input': {
			return relisted(state);
		}
		case 'snap-point-requested': {
			return requested(state, event.value);
		}
		case 'opened': {
			return touchListened({ state: rest(state), commands: [] });
		}
		case 'hidden': {
			return { state: rest(state), commands: [] };
		}
		case 'closed': {
			return touchUnlistened(unchanged(state));
		}
		case 'destroyed': {
			return touchUnlistened({ state: { kind: 'destroyed' }, commands: [] });
		}
		case 'swipe-pressed':
		case 'swipe-attributed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-unclaimed':
		case 'swipe-moved-other-button':
		case 'swipe-close-answered':
		case 'open-input-frame-ended': {
			return unchanged(state);
		}
	}
}
