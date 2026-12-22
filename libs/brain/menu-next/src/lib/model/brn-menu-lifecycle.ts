import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { brnMenuGraceStopped } from './brn-menu-grace';
import {
	BRN_MENU_FREE,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuFocusAsk,
	type BrnMenuFocusCommand,
	type BrnMenuLive,
	type BrnMenuPending,
	type BrnMenuRenderedFocus,
	type BrnMenuState,
	type BrnMenuStepCommand,
	type BrnMenuStepped,
	brnMenuBrowsing,
} from './brn-menu-model';
import { brnMenuEntryIndex, brnMenuReachable } from './brn-menu-navigation';
import { BRN_TYPEAHEAD_IDLE } from './brn-menu-typeahead';

/** A step to a state with these commands, at most one focus, and a free pointer. */
export function brnMenuStepOf<Item>(
	state: BrnMenuState<Item>,
	commands: readonly BrnMenuStepCommand<Item>[] = [],
	focus: BrnMenuFocusAsk<Item> | null = null,
): BrnMenuStepped<Item> {
	return { state, commands, focus, result: BRN_MENU_FREE };
}

/** The step that closes a live menu: idle, with no entry, request or held point. */
export function brnMenuClosed<Item>(state: BrnMenuLive<Item>): BrnMenuStepped<Item> {
	return brnMenuStepOf(
		{
			kind: 'idle',
			items: state.items,
			direction: state.direction,
			highlighted: state.highlighted,
			entry: null,
			highlightedBy: 'none',
			focusing: null,
			highlightReason: state.highlightReason,
			pointer: null,
		},
		state.kind === 'browsing' ? brnMenuGraceStopped(state.grace) : [],
	);
}

/** The step that starts an opening and waits for the popup to render. */
export function brnMenuOpened<Item>(
	state: BrnMenuLive<Item>,
	pending: BrnMenuPending,
	direction: BrnTextDirection | null,
): BrnMenuStepped<Item> {
	const stopped = state.kind === 'browsing' ? brnMenuGraceStopped(state.grace) : [];
	return brnMenuStepOf(
		{
			kind: 'opening',
			pending,
			items: state.items,
			direction: direction ?? state.direction,
			highlighted: state.highlighted,
			entry: null,
			highlightedBy: 'none',
			focusing: null,
			highlightReason: state.highlightReason,
			pointer: null,
		},
		[...stopped, { type: 'await-render' }],
	);
}

function entered<Item>(
	entries: readonly BrnMenuEntry<Item>[],
	pending: BrnMenuPending,
	highlighted: Item | null,
	focus: BrnMenuRenderedFocus,
): BrnMenuFocusCommand<Item> | null {
	switch (pending) {
		case 'first':
		case 'last': {
			const reachable = entries.map((entry) => brnMenuReachable(entry.focusability, 'entry'));
			const entry = entries[brnMenuEntryIndex(reachable, pending)];
			if (entry !== undefined) return { type: 'focus-item', item: entry.item, scroll: 'reveal' };
			return focus === 'inside' ? null : { type: 'focus-popup' };
		}
		case 'none': {
			return highlighted === null ? null : { type: 'focus-popup' };
		}
	}
}

/** The step for a rendered popup: an opening becomes browsing and focuses its entry. */
export function brnMenuRendered<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'rendered' }>,
): BrnMenuStepped<Item> {
	switch (state.kind) {
		case 'idle': {
			return brnMenuStepOf(state);
		}
		case 'browsing': {
			return brnMenuStepOf({ ...state, typeahead: BRN_TYPEAHEAD_IDLE });
		}
		case 'opening': {
			const base = {
				items: state.items,
				direction: state.direction,
				highlighted: state.highlighted,
				entry: state.entry,
				highlightedBy: state.highlightedBy,
				focusing: state.focusing,
				highlightReason: state.highlightReason,
				pointer: state.pointer,
			};
			if (!event.open) return brnMenuStepOf({ kind: 'idle', ...base });
			const focus = entered(event.entries, state.pending, state.highlighted, event.focus);
			const entry = focus?.type === 'focus-item' ? focus.item : null;
			const ask = focus === null ? null : { command: focus, reason: 'none' as const };
			return brnMenuStepOf(brnMenuBrowsing({ ...base, entry }), [], ask);
		}
	}
}
