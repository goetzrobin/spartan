import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { brnMenuGraceStopped } from './brn-menu-grace';
import {
	BRN_MENU_FREE,
	type BrnMenuCommand,
	type BrnMenuEntry,
	type BrnMenuLive,
	type BrnMenuPending,
	type BrnMenuState,
	type BrnMenuStep,
	brnMenuBrowsing,
} from './brn-menu-model';
import { brnMenuEntryIndex, brnMenuReachable } from './brn-menu-navigation';
import { BRN_TYPEAHEAD_IDLE } from './brn-menu-typeahead';

/** A step to a state with these commands and a free pointer. */
export function brnMenuStepOf<Item>(
	state: BrnMenuState<Item>,
	commands: readonly BrnMenuCommand<Item>[] = [],
): BrnMenuStep<Item> {
	return { state, commands, result: BRN_MENU_FREE };
}

/** The step that closes a live menu: idle, with no entry, request or held point. */
export function brnMenuClosed<Item>(state: BrnMenuLive<Item>): BrnMenuStep<Item> {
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
): BrnMenuStep<Item> {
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
): readonly BrnMenuCommand<Item>[] {
	switch (pending) {
		case 'first':
		case 'last': {
			const reachable = entries.map((entry) => brnMenuReachable(entry.focusability, 'entry'));
			const entry = entries[brnMenuEntryIndex(reachable, pending)];
			return entry === undefined
				? [{ type: 'focus-popup' }]
				: [{ type: 'focus-item', item: entry.item, scroll: 'reveal' }];
		}
		case 'none': {
			return highlighted === null ? [] : [{ type: 'focus-popup' }];
		}
	}
}

function entryOf<Item>(commands: readonly BrnMenuCommand<Item>[]): Item | null {
	for (const command of commands) if (command.type === 'focus-item') return command.item;
	return null;
}

/** The step for a rendered popup: an opening becomes browsing and focuses its entry. */
export function brnMenuRendered<Item>(
	state: BrnMenuLive<Item>,
	open: boolean,
	entries: readonly BrnMenuEntry<Item>[],
): BrnMenuStep<Item> {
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
			if (!open) return brnMenuStepOf({ kind: 'idle', ...base });
			const commands = entered(entries, state.pending, state.highlighted);
			return brnMenuStepOf(brnMenuBrowsing({ ...base, entry: entryOf(commands) }), commands);
		}
	}
}
