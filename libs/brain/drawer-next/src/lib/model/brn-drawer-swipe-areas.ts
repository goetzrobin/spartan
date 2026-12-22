import {
	type BrnDrawerSwipeAreaCommand,
	type BrnDrawerSwipeAreaContext,
	type BrnDrawerSwipeAreaEvent,
	type BrnDrawerSwipeAreaHeld,
	type BrnDrawerSwipeAreaKey,
	type BrnDrawerSwipeAreaState,
	type BrnDrawerSwipeAreaStep,
	brnInitialDrawerSwipeArea,
	nextBrnDrawerSwipeArea,
} from './brn-drawer-swipe-area';

export interface BrnDrawerSwipeAreasState {
	readonly gestures: readonly BrnDrawerSwipeAreaHeld[];
}

export interface BrnDrawerSwipeAreasStep {
	readonly state: BrnDrawerSwipeAreasState;
	readonly commands: readonly BrnDrawerSwipeAreaCommand[];
}

export function brnInitialDrawerSwipeAreas(): BrnDrawerSwipeAreasState {
	return { gestures: [] };
}

export function brnDrawerSwipeAreaOf(
	state: BrnDrawerSwipeAreasState,
	area: BrnDrawerSwipeAreaKey,
): BrnDrawerSwipeAreaState {
	return state.gestures.find((gesture) => gesture.area === area) ?? brnInitialDrawerSwipeArea();
}

function heldBy(state: BrnDrawerSwipeAreaState): readonly BrnDrawerSwipeAreaHeld[] {
	return state.kind === 'idle' ? [] : [state];
}

function movesPopup(before: BrnDrawerSwipeAreaState, after: BrnDrawerSwipeAreaState): boolean {
	return after.kind === 'swiping' && (before.kind !== 'swiping' || before.shown !== after.shown);
}

function placed(
	gestures: readonly BrnDrawerSwipeAreaHeld[],
	area: BrnDrawerSwipeAreaKey,
	before: BrnDrawerSwipeAreaState,
	after: BrnDrawerSwipeAreaState,
): readonly BrnDrawerSwipeAreaHeld[] {
	if (before.kind === 'idle' || movesPopup(before, after)) {
		return [...gestures.filter((gesture) => gesture.area !== area), ...heldBy(after)];
	}
	return gestures.flatMap((gesture) => (gesture.area === area ? heldBy(after) : [gesture]));
}

function inEvery(
	state: BrnDrawerSwipeAreasState,
	step: (gesture: BrnDrawerSwipeAreaHeld) => BrnDrawerSwipeAreaStep,
): BrnDrawerSwipeAreasStep {
	const steps = state.gestures.map(step);
	return {
		state: { gestures: steps.flatMap((next) => heldBy(next.state)) },
		commands: steps.flatMap((next) => next.commands),
	};
}

export function nextBrnDrawerSwipeAreas(
	state: BrnDrawerSwipeAreasState,
	event: BrnDrawerSwipeAreaEvent,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreasStep {
	switch (event.type) {
		case 'drawer-opened':
		case 'area-popup-mounted': {
			return inEvery(state, (gesture) => nextBrnDrawerSwipeArea(gesture, event, context));
		}
		case 'area-pressed':
		case 'area-moved':
		case 'area-moved-with-two-fingers':
		case 'area-released':
		case 'area-moved-unpressed':
		case 'area-moved-other-button':
		case 'area-cancelled':
		case 'area-disabled': {
			const before = brnDrawerSwipeAreaOf(state, event.area);
			const { state: after, commands } = nextBrnDrawerSwipeArea(before, event, context);
			return { state: { gestures: placed(state.gestures, event.area, before, after) }, commands };
		}
	}
}
