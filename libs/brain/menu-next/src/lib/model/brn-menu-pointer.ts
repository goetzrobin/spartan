import {
	BRN_MENU_FREE,
	type BrnMenuEvent,
	type BrnMenuLive,
	type BrnMenuState,
	type BrnMenuStep,
} from './brn-menu-model';

/**
 * A pointer move to the point the menu holds did not move: a list scrolling under a resting pointer
 * fires one (mui/base-ui#4002). It changes nothing. A move with no point held counts, as Base UI takes
 * every move outside WebKit (useListNavigation.ts:682-689, event.ts:65-70).
 */
export function brnMenuStationary<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): BrnMenuStep<Item, Input> | null {
	if (event.type !== 'pointer-moved' || state.pointer === null) return null;
	const still = state.pointer.x === event.point.x && state.pointer.y === event.point.y;
	return still ? { state, commands: [], result: BRN_MENU_FREE } : null;
}

/** The point a step leaves held: a move over the open menu records where it went. */
export function brnMenuPointerNoted<Item, Input>(
	event: BrnMenuEvent<Item, Input>,
	step: BrnMenuStep<Item, Input>,
): BrnMenuStep<Item, Input> {
	const state: BrnMenuState<Item, Input> = step.state;
	if (state.kind !== 'browsing') return step;
	if (event.type !== 'pointer-moved' && event.type !== 'popup-pointer-moved') return step;
	return { ...step, state: { ...state, pointer: event.point } };
}
