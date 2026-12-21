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
import { brnMenuClosed, brnMenuOpened, brnMenuRendered, brnMenuStepOf as stepOf } from './brn-menu-lifecycle';
import {
	type BrnMenuContext,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuFocusAsk,
	type BrnMenuGrace,
	type BrnMenuLive,
	type BrnMenuStepped,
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
import { type BrnMenuMove, brnMenuNextFocusable, brnMenuReachable } from './brn-menu-navigation';
import { brnTypeahead } from './brn-menu-typeahead';

function indexOf<Item>(entries: readonly BrnMenuEntry<Item>[], item: Item | null): number {
	return item === null ? -1 : entries.findIndex((entry) => entry.item === item);
}

function focusAt<Item>(entries: readonly BrnMenuEntry<Item>[], index: number): BrnMenuFocusAsk<Item> | null {
	const entry = entries[index];
	return entry === undefined
		? null
		: { command: { type: 'focus-item', item: entry.item, scroll: 'reveal' }, reason: 'keyboard' };
}

function removed<Item>(state: BrnMenuLive<Item>, item: Item): BrnMenuStepped<Item> {
	const next = brnMenuUnregistered(state, item);
	if (next.kind !== 'browsing' || next.grace.kind === 'none' || next.grace.path.trigger !== item) return stepOf(next);
	return stepOf({ ...next, grace: { kind: 'none' } }, brnMenuGraceStopped(next.grace));
}

function focused<Item>(state: BrnMenuLive<Item>, item: Item): BrnMenuStepped<Item> {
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

function blurred<Item>(state: BrnMenuLive<Item>, item: Item): BrnMenuLive<Item> {
	return { ...state, highlighted: state.highlighted === item ? null : state.highlighted };
}

function moved<Item>(
	state: BrnMenuLive<Item>,
	move: BrnMenuMove,
	entries: readonly BrnMenuEntry<Item>[],
	context: BrnMenuContext,
): BrnMenuStepped<Item> {
	if (context.disabled) return stepOf(state);
	const via = context.skipDisabled ? 'arrow-skipping-disabled' : 'arrow';
	const index = brnMenuNextFocusable(
		entries.map((entry) => brnMenuReachable(entry.focusability, via)),
		indexOf(entries, state.highlighted),
		move,
		context.loopFocus,
	);
	return stepOf(state, [], focusAt(entries, index));
}

function typed<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'typed' }>,
	context: BrnMenuContext,
): BrnMenuStepped<Item> {
	if (state.kind !== 'browsing' || context.disabled) return stepOf(state);
	const labels = event.entries.map((entry) => (brnMenuReachable(entry.focusability, 'typeahead') ? entry.label : null));
	const step = brnTypeahead(state.typeahead, event.key, event.at, labels, indexOf(event.entries, state.highlighted));
	return stepOf({ ...state, typeahead: step.state }, [], focusAt(event.entries, step.match));
}

function leftItem<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'pointer-left-item' }>,
): BrnMenuStepped<Item> {
	const left = graced(state, (grace) => brnMenuGraceLeftItem(grace, event.item));
	if (state.highlighted !== event.item || event.toItem || event.submenuOpen) return left;
	return { ...left, focus: { command: { type: 'focus-popup', when: 'always' }, reason: 'pointer' } };
}

function timed<Item>(
	state: BrnMenuLive<Item>,
	elapsed: (grace: BrnMenuGrace<Item>) => BrnMenuRest<Item> | null,
): BrnMenuStepped<Item> {
	if (state.kind !== 'browsing') return stepOf(state);
	const rest = elapsed(state.grace);
	if (rest === null) return stepOf(state);
	const focus = rest.focus === null ? null : { type: 'focus-item' as const, item: rest.focus, scroll: 'none' as const };
	return stepOf(
		{ ...state, grace: rest.grace },
		rest.commands,
		focus === null ? null : { command: focus, reason: 'pointer' },
	);
}

/** One step of a live menu; `nextBrnMenuState` (brn-menu-update.ts) wraps it. */
export function brnMenuStepped<Item>(
	state: BrnMenuLive<Item>,
	event: BrnMenuEvent<Item>,
	context: BrnMenuContext,
): BrnMenuStepped<Item> {
	switch (event.type) {
		case 'item-registered': {
			return stepOf({ ...state, items: [...state.items, event.item] });
		}
		case 'item-unregistered': {
			return removed(state, event.item);
		}
		case 'opening': {
			return brnMenuOpened(state, event.highlight, null);
		}
		case 'popup-mounted': {
			return brnMenuOpened(state, state.kind === 'opening' ? state.pending : 'none', event.direction);
		}
		case 'rendered': {
			return brnMenuRendered(state, event.open, event.entries);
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
			return brnMenuClosed(state);
		}
		case 'destroyed': {
			return stepOf({ kind: 'destroyed' }, state.kind === 'browsing' ? brnMenuGraceStopped(state.grace) : []);
		}
	}
}
