import type { BrnPressInput } from '@spartan-ng/brain/core';
import { type BrnFilterState, type BrnHighlightReason, brnFilterInputValue } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import type { BrnMenuSubmenuLeft, BrnMenuSubmenuReason } from './brn-menu-focus-state';
import { brnMenuHighlightReason } from './brn-menu-highlight';
import {
	type BrnMenuEvent,
	type BrnMenuOpenedBy,
	type BrnMenuState,
	brnMenuHighlightReasonOf,
	brnMenuHighlighted,
} from './brn-menu-model';

export function brnMenuFilterStateOf<Item, Input>(state: BrnMenuState<Item, Input>): BrnFilterState<Item> {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return { kind: 'destroyed' };
	return state.focus.filter;
}

export function brnMenuInputOf<Item, Input>(state: BrnMenuState<Item, Input>): Input | null {
	if (state.kind === 'destroyed' || state.focus.kind === 'roving') return null;
	return state.focus.input;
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

/** Why the focus came back from a submenu: a key closed it, or something else did. */
export function brnMenuReturnReason(closed: BrnPopoverChangeReason | null): BrnMenuSubmenuReason {
	return closed === 'list-navigation' || closed === 'escape-key' ? 'keyboard' : 'none';
}

/** A new highlight closes a submenu when another item gets it, or when the query filters its own item out. */
export function brnMenuSubmenuLeft(focused: boolean, closed: BrnPopoverChangeReason): BrnMenuSubmenuLeft {
	if (!focused) return 'without-focus';
	return closed === 'none' || closed === 'trigger-hover' || closed === 'sibling-open' ? 'by-highlight' : 'otherwise';
}

const RETURNS_FOCUS: readonly BrnPopoverChangeReason[] = [
	'escape-key',
	'list-navigation',
	'close-press',
	'close-watcher',
	'imperative-action',
	'trigger-press',
];

/** Whether the focus goes back to the trigger when a submenu closes: not when an item, a press or Tab takes it elsewhere. */
export function brnMenuReturnsFocus(closed: BrnPopoverChangeReason): boolean {
	return RETURNS_FOCUS.includes(closed);
}

export function brnMenuOpenedBy(input: BrnPressInput | null): BrnMenuOpenedBy {
	if (input === null) return 'program';
	return input === 'keyboard' ? 'keyboard' : 'pointer';
}
