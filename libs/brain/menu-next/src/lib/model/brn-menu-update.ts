import { brnMenuFocusRecorded } from './brn-menu-focus-request';
import type {
	BrnMenuContext,
	BrnMenuEvent,
	BrnMenuLive,
	BrnMenuState,
	BrnMenuStep,
	BrnMenuStepped,
} from './brn-menu-model';
import { BRN_MENU_FREE } from './brn-menu-model';
import { brnMenuPointerNoted, brnMenuStationary } from './brn-menu-pointer';
import { brnMenuStepped } from './brn-menu-steps';
import { brnMenuFilterContext, brnMenuVirtualStepped } from './brn-menu-virtual-focus';

function focusSettled<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	context: BrnMenuContext,
	step: BrnMenuStepped<Item, Input>,
): BrnMenuStep<Item, Input> {
	switch (state.focus.kind) {
		case 'roving': {
			return brnMenuFocusRecorded(state.focus, event, step);
		}
		case 'virtual': {
			return brnMenuVirtualStepped(
				state.focus,
				event,
				step,
				brnMenuFilterContext(state.direction, context),
				context.reannounce,
			);
		}
	}
}

/**
 * The menu's update: a destroyed menu ignores every event, and so does an open one a stationary pointer
 * move reaches. A live one takes a step, which then records the focus request it leaves, why the
 * highlight moved, and where the pointer went.
 */
export function nextBrnMenuState<Item, Input>(
	state: BrnMenuState<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	context: BrnMenuContext,
): BrnMenuStep<Item, Input> {
	if (state.kind === 'destroyed') return { state, commands: [], result: BRN_MENU_FREE };
	const stationary = brnMenuStationary(state, event);
	if (stationary !== null) return stationary;
	return brnMenuPointerNoted(event, focusSettled(state, event, context, brnMenuStepped(state, event, context)));
}
