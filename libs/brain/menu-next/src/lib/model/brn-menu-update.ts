import { brnMenuFocusRecorded } from './brn-menu-focus-request';
import type { BrnMenuContext, BrnMenuEvent, BrnMenuState, BrnMenuStep } from './brn-menu-model';
import { BRN_MENU_FREE } from './brn-menu-model';
import { brnMenuPointerNoted, brnMenuStationary } from './brn-menu-pointer';
import { brnMenuStepped } from './brn-menu-steps';

/**
 * The menu's update: a destroyed menu ignores every event, and so does an open one a stationary pointer
 * move reaches. A live one takes a step, which then records the focus request it leaves, why the
 * highlight moved, and where the pointer went.
 */
export function nextBrnMenuState<Item>(
	state: BrnMenuState<Item>,
	event: BrnMenuEvent<Item>,
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	if (state.kind === 'destroyed') return { state, commands: [], result: BRN_MENU_FREE };
	const stationary = brnMenuStationary(state, event);
	if (stationary !== null) return stationary;
	return brnMenuPointerNoted(event, brnMenuFocusRecorded(state, event, brnMenuStepped(state, event, context)));
}
