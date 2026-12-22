import type { BrnFilterState, BrnHighlightReason } from '@spartan-ng/brain/core/pure';
import { brnMenuHighlightReason } from './brn-menu-highlight';
import { type BrnMenuEvent, type BrnMenuState, brnMenuHighlightReasonOf, brnMenuHighlighted } from './brn-menu-model';

export function brnMenuFilterStateOf<Item, Input>(state: BrnMenuState<Item, Input>): BrnFilterState<Item> {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return { kind: 'destroyed' };
	return state.focus.filter;
}

export function brnMenuInputOf<Item, Input>(state: BrnMenuState<Item, Input>): Input | null {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return null;
	return state.focus.input;
}

export function brnMenuReturnsFocus<Item, Input>(state: BrnMenuState<Item, Input>): boolean {
	return state.kind !== 'destroyed' && state.focus.kind === 'virtual' && state.focus.inputFocus === 'returning';
}

/** The reason to report for a highlight an event changed: a virtual one that cleared takes the event's. */
export function brnMenuReportedReason<Item, Input>(
	state: BrnMenuState<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): BrnHighlightReason {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return brnMenuHighlightReasonOf(state);
	return brnMenuHighlighted(state) === null ? brnMenuHighlightReason(null, event) : brnMenuHighlightReasonOf(state);
}
