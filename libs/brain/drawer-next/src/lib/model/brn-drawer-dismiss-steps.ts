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
	unchanged,
	type Awaiting,
	type Dismissed,
	type Dismissing,
} from './brn-drawer-step-helpers';

function answer(state: Dismissing, answered: BrnDrawerSwipeCloseAnswer, context: BrnDrawerContext): BrnDrawerStep {
	switch (answered) {
		case 'closing': {
			return dismissedFrom(state, context);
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
): BrnDrawerStep {
	const back = restored(state, context);
	if (back.state.kind === 'destroyed') {
		return back;
	}
	const pressed = press(back.state, source, pointer, context);
	return { state: pressed.state, commands: [...back.commands, ...pressed.commands] };
}

export function awaiting(state: Awaiting, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	const step = awaitingStep(state, event, context);
	const waitPending = event.type !== 'open-input-frame-ended';
	if (!waitPending || step.state.kind === 'awaiting-close') {
		return step;
	}
	return { state: step.state, commands: [{ type: 'cancel-open-input-frame' }, ...step.commands] };
}

function awaitingStep(state: Awaiting, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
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
			return requested(rest(state), event.value);
		}
		case 'swipe-pressed': {
			return pressedAfterRestore(state, event.source, event.pointer, context);
		}
		case 'closed': {
			return dismissedFrom(state, context);
		}
		case 'open-input-frame-ended': {
			return frameEnded(state, event.outcome, context);
		}
		case 'opened':
		case 'hidden': {
			return restored(state, context);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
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
		case 'swipe-moved-other-button':
		case 'open-input-frame-ended':
		case 'opened':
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
		case 'swipe-moved-other-button':
		case 'swipe-close-answered':
		case 'open-input-frame-ended':
		case 'closed': {
			return unchanged(state);
		}
	}
}
