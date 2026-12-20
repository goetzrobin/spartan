import { brnMenuFocusRecorded } from './brn-menu-focus-request';
import type { BrnMenuContext, BrnMenuEvent, BrnMenuState, BrnMenuStep } from './brn-menu-model';
import { BRN_MENU_FREE } from './brn-menu-model';
import { brnMenuStepped } from './brn-menu-steps';

/**
 * The menu's update: a destroyed menu ignores every event; a live one takes a step, which then records
 * the focus request it leaves and why the highlight moved.
 */
export function nextBrnMenuState<Item>(
	state: BrnMenuState<Item>,
	event: BrnMenuEvent<Item>,
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	if (state.kind === 'destroyed') return { state, commands: [], result: BRN_MENU_FREE };
	return brnMenuFocusRecorded(state, event, brnMenuStepped(state, event, context));
}
