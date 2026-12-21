import type { BrnTextDirection } from '@spartan-ng/brain/core';
import {
	type BrnMenuRest,
	brnMenuGraceEnded,
	brnMenuGraceIdled,
	brnMenuGraceLeftItem,
	brnMenuGraceLeftPopup,
	brnMenuGraceRested,
	brnMenuGraceStarted,
	brnMenuGraceStopped,
	brnMenuGraceSubmenuEntered,
	brnMenuGraceSurfaceMoved,
} from './brn-menu-grace';
import {
	BRN_MENU_FREE,
	type BrnMenuCommand,
	type BrnMenuContext,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuGrace,
	type BrnMenuLive,
	type BrnMenuPending,
	type BrnMenuState,
	type BrnMenuStep,
	brnMenuBrowsing,
} from './brn-menu-model';
import {
	brnMenuEntered,
	brnMenuMoved,
	brnMenuMovedFocus,
	brnMenuPointed,
	brnMenuPointerGone,
	brnMenuUnhighlightCause,
	brnMenuUnregistered,
	brnMenuGraced as graced,
} from './brn-menu-motion';
import { type BrnMenuMove, brnMenuEntryIndex, brnMenuNextFocusable, brnMenuReachable } from './brn-menu-navigation';
import { BRN_TYPEAHEAD_IDLE, brnTypeahead } from './brn-menu-typeahead';

function stepOf<Item>(state: BrnMenuState<Item>, commands: readonly BrnMenuCommand<Item>[] = []): BrnMenuStep<Item> {
	return { state, commands, result: BRN_MENU_FREE };
}

function indexOf<Item>(entries: readonly BrnMenuEntry<Item>[], item: Item | null): number {
	return item === null ? -1 : entries.findIndex((entry) => entry.item === item);
}

function focusAt<Item>(entries: readonly BrnMenuEntry<Item>[], index: number): readonly BrnMenuCommand<Item>[] {
	const entry = entries[index];
	return entry === undefined ? [] : [{ type: 'focus-item', item: entry.item, scroll: 'reveal' }];
}

function removed<Item>(state: BrnMenuLive<Item>, item: Item): BrnMenuStep<Item> {
	const next = brnMenuUnregistered(state, item);
	if (next.kind !== 'browsing' || next.grace.kind === 'none' || next.grace.trigger !== item) return stepOf(next);
	return stepOf({ ...next, grace: { kind: 'none' } }, brnMenuGraceStopped(next.grace));
}

function focused<Item>(state: BrnMenuLive<Item>, item: Item): BrnMenuStep<Item> {
	if (state.highlightedBy !== 'move' && state.entry === item) {
		return stepOf({ ...state, highlighted: item, highlightedBy: 'open' });
	}
	if (state.highlightedBy === 'move' && state.highlighted === item) return stepOf(state);
	const others = state.items.filter((other) => other !== item);
	return stepOf(
		{ ...state, highlighted: item, highlightedBy: 'move' },
		others.length === 0
			? []
			: [{ type: 'items-unhighlighted', items: others, cause: brnMenuUnhighlightCause(state, item) }],
	);
}

function closed<Item>(state: BrnMenuLive<Item>): BrnMenuStep<Item> {
	return stepOf(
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

function blurred<Item>(state: BrnMenuLive<Item>, item: Item): BrnMenuLive<Item> {
	return { ...state, highlighted: state.highlighted === item ? null : state.highlighted };
}

function opened<Item>(
	state: BrnMenuLive<Item>,
	pending: BrnMenuPending,
	direction: BrnTextDirection | null,
): BrnMenuStep<Item> {
	const stopped = state.kind === 'browsing' ? brnMenuGraceStopped(state.grace) : [];
	return stepOf(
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

function rendered<Item>(
	state: BrnMenuLive<Item>,
	open: boolean,
	entries: readonly BrnMenuEntry<Item>[],
): BrnMenuStep<Item> {
	switch (state.kind) {
		case 'idle': {
			return stepOf(state);
		}
		case 'browsing': {
			return stepOf({ ...state, typeahead: BRN_TYPEAHEAD_IDLE });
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
			if (!open) return stepOf({ kind: 'idle', ...base });
			const commands = entered(entries, state.pending, state.highlighted);
			return stepOf(brnMenuBrowsing({ ...base, entry: entryOf(commands) }), commands);
		}
	}
}

function moved<Item>(
	state: BrnMenuLive<Item>,
	move: BrnMenuMove,
	entries: readonly BrnMenuEntry<Item>[],
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	if (context.disabled) return stepOf(state);
	const via = context.skipDisabled ? 'arrow-skipping-disabled' : 'arrow';
	const index = brnMenuNextFocusable(
		entries.map((entry) => brnMenuReachable(entry.focusability, via)),
		indexOf(entries, state.highlighted),
		move,
		context.loopFocus,
	);
	return stepOf(state, focusAt(entries, index));
}

function typed<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'typed' }>,
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	if (state.kind !== 'browsing' || context.disabled) return stepOf(state);
	const labels = event.entries.map((entry) => (brnMenuReachable(entry.focusability, 'typeahead') ? entry.label : null));
	const step = brnTypeahead(state.typeahead, event.key, event.at, labels, indexOf(event.entries, state.highlighted));
	return stepOf({ ...state, typeahead: step.state }, focusAt(event.entries, step.match));
}

function leftItem<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'pointer-left-item' }>,
): BrnMenuStep<Item> {
	const left = graced(state, (grace) => brnMenuGraceLeftItem(grace, event.item));
	if (state.highlighted !== event.item || event.toItem || event.submenuOpen) return left;
	return { ...left, commands: [...left.commands, { type: 'focus-popup' }] };
}

function timed<Item>(
	state: BrnMenuLive<Item>,
	elapsed: (grace: BrnMenuGrace<Item>) => BrnMenuRest<Item> | null,
): BrnMenuStep<Item> {
	if (state.kind !== 'browsing') return stepOf(state);
	const rest = elapsed(state.grace);
	if (rest === null) return stepOf(state);
	return stepOf({ ...state, grace: rest.grace }, rest.commands);
}

/** One step of a live menu; `nextBrnMenuState` (brn-menu-update.ts) wraps it. */
export function brnMenuStepped<Item>(
	state: BrnMenuLive<Item>,
	event: BrnMenuEvent<Item>,
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	switch (event.type) {
		case 'item-registered': {
			return stepOf({ ...state, items: [...state.items, event.item] });
		}
		case 'item-unregistered': {
			return removed(state, event.item);
		}
		case 'opening': {
			return opened(state, event.highlight, null);
		}
		case 'popup-mounted': {
			return opened(state, state.kind === 'opening' ? state.pending : 'none', event.direction);
		}
		case 'rendered': {
			return rendered(state, event.open, event.entries);
		}
		case 'key-moved': {
			return brnMenuPointerGone(moved(state, event.move, event.entries, context), null);
		}
		case 'typed': {
			return brnMenuPointerGone(typed(state, event, context), null);
		}
		case 'item-focused': {
			return focused(state.focusing === null ? state : { ...state, focusing: null }, event.item);
		}
		case 'item-blurred': {
			return stepOf(blurred(state, event.item));
		}
		case 'pointer-left-item': {
			return brnMenuPointerGone(leftItem(state, event), event.item);
		}
		case 'trigger-pointer-left': {
			return graced(state, (grace) => brnMenuGraceStarted(grace, event, context.graceIdleMs));
		}
		case 'pointer-entered': {
			return brnMenuEntered(state, event, brnMenuPointed(state, event, context));
		}
		case 'pointer-moved': {
			return brnMenuMovedFocus(brnMenuMoved(state, brnMenuPointed(state, event, context), event.item), event);
		}
		case 'popup-pointer-moved': {
			const step = graced(state, (grace) =>
				brnMenuGraceSurfaceMoved(grace, event.point, event.rows, {
					idleMs: context.graceIdleMs,
					rowReach: context.graceRowReach,
				}),
			);
			return brnMenuMoved(state, step, null);
		}
		case 'popup-pointer-left': {
			return brnMenuPointerGone(
				graced(state, (grace) => brnMenuGraceLeftPopup(grace, context.graceIdleMs)),
				null,
			);
		}
		case 'submenu-pointer-entered': {
			return graced(state, (grace) => brnMenuGraceSubmenuEntered(grace, event.item));
		}
		case 'popup-unmounted': {
			return graced(state, brnMenuGraceEnded);
		}
		case 'rest-elapsed': {
			return timed(state, (grace) => brnMenuGraceRested(grace, event.item));
		}
		case 'idle-elapsed': {
			return timed(state, brnMenuGraceIdled);
		}
		case 'closed': {
			return closed(state);
		}
		case 'destroyed': {
			return stepOf({ kind: 'destroyed' }, state.kind === 'browsing' ? brnMenuGraceStopped(state.grace) : []);
		}
	}
}
