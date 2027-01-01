import { brnMenuFocusHighlighted } from './brn-menu-focus-state';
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
	brnMenuUnhighlighted,
	brnMenuUnregistered,
	brnMenuGraced as graced,
} from './brn-menu-motion';
import { type BrnMenuMove, brnMenuMoveAfterClose, brnMenuNextFocusable, brnMenuReachable } from './brn-menu-navigation';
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

function removed<Item, Input>(state: BrnMenuLive<Item, Input>, item: Item): BrnMenuStepped<Item, Input> {
	const next = brnMenuUnregistered(state, item);
	if (next.kind !== 'browsing' || next.grace.kind === 'none' || next.grace.path.trigger !== item) return stepOf(next);
	return stepOf({ ...next, grace: { kind: 'none' } }, brnMenuGraceStopped(next.grace));
}

function registered<Item, Input>(state: BrnMenuLive<Item, Input>, item: Item): BrnMenuLive<Item, Input> {
	const focus = state.focus;
	switch (focus.kind) {
		case 'roving': {
			return { ...state, focus: { ...focus, items: [...focus.items, item] } };
		}
		case 'virtual': {
			return state;
		}
	}
}

function focused<Item, Input>(state: BrnMenuLive<Item, Input>, item: Item): BrnMenuStepped<Item, Input> {
	const focus = state.focus;
	switch (focus.kind) {
		case 'virtual': {
			return stepOf(state, brnMenuUnhighlighted(state, item));
		}
		case 'roving': {
			const answered = { ...focus, focusing: null };
			if (focus.highlightedBy !== 'move' && focus.entry === item) {
				return stepOf({ ...state, focus: { ...answered, highlighted: item, highlightedBy: 'open' } });
			}
			if (focus.highlightedBy === 'move' && focus.highlighted === item) return stepOf({ ...state, focus: answered });
			return stepOf(
				{ ...state, focus: { ...answered, highlighted: item, highlightedBy: 'move' } },
				brnMenuUnhighlighted(state, item),
			);
		}
	}
}

function blurred<Item, Input>(state: BrnMenuLive<Item, Input>, item: Item): BrnMenuLive<Item, Input> {
	const focus = state.focus;
	switch (focus.kind) {
		case 'roving': {
			return focus.highlighted === item ? { ...state, focus: { ...focus, highlighted: null } } : state;
		}
		case 'virtual': {
			return state;
		}
	}
}

function moved<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	move: BrnMenuMove,
	entries: readonly BrnMenuEntry<Item>[],
	context: BrnMenuContext,
	from: Item | null = brnMenuFocusHighlighted(state.focus),
): BrnMenuStepped<Item, Input> {
	if (context.disabled) return stepOf(state);
	const via = context.skipDisabled ? 'arrow-skipping-disabled' : 'arrow';
	const index = brnMenuNextFocusable(
		entries.map((entry) => brnMenuReachable(entry.focusability, via)),
		indexOf(entries, from),
		move,
		context.loop === 'wrap',
	);
	return stepOf(state, [], focusAt(entries, index));
}

function typed<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	event: Extract<BrnMenuEvent<Item, Input>, { type: 'typed' }>,
	context: BrnMenuContext,
): BrnMenuStepped<Item, Input> {
	if (state.kind !== 'browsing' || context.disabled) return stepOf(state);
	const labels = event.entries.map((entry) => (brnMenuReachable(entry.focusability, 'typeahead') ? entry.label : null));
	const highlighted = indexOf(event.entries, brnMenuFocusHighlighted(state.focus));
	const step = brnTypeahead(state.typeahead, event.key, event.at, labels, highlighted);
	return stepOf({ ...state, typeahead: step.state }, [], focusAt(event.entries, step.match));
}

function leftItem<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	event: Extract<BrnMenuEvent<Item, Input>, { type: 'pointer-left-item' }>,
): BrnMenuStepped<Item, Input> {
	const left = graced(state, (grace) => brnMenuGraceLeftItem(grace, event.item));
	const loses = state.focus.kind === 'roving' && state.focus.highlighted === event.item;
	if (!loses || event.toItem || event.submenuOpen) return left;
	return { ...left, focus: { command: { type: 'focus-popup' }, reason: 'pointer' } };
}

function timed<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	elapsed: (grace: BrnMenuGrace<Item>) => BrnMenuRest<Item> | null,
): BrnMenuStepped<Item, Input> {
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
export function brnMenuStepped<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	context: BrnMenuContext,
): BrnMenuStepped<Item, Input> {
	switch (event.type) {
		case 'item-registered': {
			return stepOf(registered(state, event.item));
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
			return brnMenuRendered(state, event);
		}
		case 'key-moved': {
			return brnMenuPointerGone(moved(state, event.move, event.entries, context), null);
		}
		case 'submenu-key-closed': {
			const move = brnMenuMoveAfterClose(event.key, context.orientation, state.direction === 'rtl');
			if (move === null) return stepOf(state);
			const from = event.focus === 'inside' ? event.item : brnMenuFocusHighlighted(state.focus);
			return brnMenuPointerGone(moved(state, move, event.entries, context, from), null);
		}
		case 'typed': {
			return brnMenuPointerGone(typed(state, event, context), null);
		}
		case 'item-focused': {
			return focused(state, event.item);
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
		case 'submenu-activated':
		case 'submenu-entered':
		case 'submenu-left':
		case 'submenu-opened':
		case 'submenu-hidden':
		case 'submenu-closed':
		case 'focused-submenu-trigger-pointed':
		case 'opened':
		case 'hidden':
		case 'filter':
		case 'input-rendered':
		case 'input-removed':
		case 'focus-off-input':
		case 'input-key-pressed':
		case 'input-focus-returned':
		case 'input-return-rendered':
		case 'input-focused':
		case 'item-hidden':
		case 'auto-highlight-changed':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return stepOf(state);
		}
		case 'closed': {
			return brnMenuClosed(state);
		}
		case 'destroyed': {
			return stepOf({ kind: 'destroyed' }, state.kind === 'browsing' ? brnMenuGraceStopped(state.grace) : []);
		}
	}
}
