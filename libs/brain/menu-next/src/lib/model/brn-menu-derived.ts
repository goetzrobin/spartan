import type { BrnMs, BrnPressInput } from '@spartan-ng/brain/core';
import { type BrnFilterState, type BrnHighlightReason, brnFilterInputValue } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverChangeReason, BrnPopoverState } from '@spartan-ng/brain/popover-next';
import type { BrnMenuSubmenuReason } from './brn-menu-focus-state';
import { brnMenuHighlightReason } from './brn-menu-highlight';
import {
	type BrnMenuEvent,
	type BrnMenuHoverTiming,
	type BrnMenuOpenedBy,
	type BrnMenuReannounce,
	type BrnMenuState,
	brnMenuHighlightReasonOf,
	brnMenuHighlighted,
} from './brn-menu-model';

type BrnPopoverOwner = Extract<BrnPopoverState, { readonly kind: 'open' }>['owner'];

export function brnMenuFilterStateOf<Item, Input>(state: BrnMenuState<Item, Input>): BrnFilterState<Item> {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return { kind: 'destroyed' };
	return state.focus.filter;
}

export function brnMenuInputOf<Item, Input>(state: BrnMenuState<Item, Input>): Input | null {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return null;
	return state.focus.input;
}

export function brnMenuMarksSelected<Item, Input>(
	state: BrnMenuState<Item, Input>,
	item: Item,
	reannounce: BrnMenuReannounce,
): boolean {
	if (reannounce === 'none' || brnMenuInputOf(state) === null || brnMenuHighlighted(state) !== item) return false;
	const filter = brnMenuFilterStateOf(state);
	return filter.kind === 'open' && filter.inputFocusVisible;
}

export function brnMenuInputValue<Item, Input>(state: BrnMenuState<Item, Input>): string {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return '';
	const { draft, filter } = state.focus;
	switch (draft.kind) {
		case 'committed':
		case 'composed': {
			return brnFilterInputValue(filter);
		}
		case 'composing': {
			return draft.text;
		}
	}
}

export function brnMenuItemsPending<Item, Input>(state: BrnMenuState<Item, Input>): boolean {
	return state.kind !== 'destroyed' && state.focus.kind === 'virtual' && state.focus.rendering === 'pending';
}

export function brnMenuHiddenItems<Item, Input>(state: BrnMenuState<Item, Input>): readonly Item[] {
	return state.kind === 'destroyed' || state.focus.kind === 'roving' ? [] : state.focus.hidden;
}

/** The reason to report for a highlight an event changed: a virtual one that cleared takes the event's. */
export function brnMenuReportedReason<Item, Input>(
	state: BrnMenuState<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): BrnHighlightReason {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return brnMenuHighlightReasonOf(state);
	return brnMenuHighlighted(state) === null ? brnMenuHighlightReason(null, event) : brnMenuHighlightReasonOf(state);
}

export function brnMenuReturnReason(closed: BrnPopoverChangeReason | null): BrnMenuSubmenuReason {
	return closed === 'list-navigation' || closed === 'escape-key' ? 'keyboard' : 'none';
}

export function brnMenuHoverTiming(delay: BrnMs): BrnMenuHoverTiming {
	return delay > 0 ? 'delayed' : 'immediate';
}

export function brnMenuOpeningInput(owner: BrnPopoverOwner): BrnPressInput | null {
	if (owner.kind === 'area') return owner.input;
	return owner.kind === 'trigger' && owner.gesture.kind === 'press' ? owner.gesture.input : null;
}

export function brnMenuOpenedBy(input: BrnPressInput | null): BrnMenuOpenedBy {
	if (input === null) return 'program';
	return input === 'keyboard' ? 'keyboard' : 'pointer';
}
