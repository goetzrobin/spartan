import type { BrnTextDirection } from '@spartan-ng/brain/core';
import {
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterEvent,
	type BrnFilterState,
	type BrnFilterStep,
	brnFilterAutoHighlights,
	brnFilterFirstHighlight,
	brnFilterHighlighted,
	brnFilterInputValue,
	brnFilterIsArrowKey,
	brnFilterTrimQuery,
	brnFilterVisibleEntries,
	nextBrnFilterState,
} from '@spartan-ng/brain/core/pure';
import type { BrnMenuFilterEvent, BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type {
	BrnMenuContext,
	BrnMenuEvent,
	BrnMenuFocusAsk,
	BrnMenuReannounce,
	BrnMenuState,
	BrnMenuStep,
	BrnMenuStepCommand,
	BrnMenuStepped,
} from './brn-menu-model';
import { brnMenuUnhighlighted } from './brn-menu-motion';
import { brnMenuNewQuery, brnMenuOpenSubmenu, brnMenuShownSubmenus } from './brn-menu-open-submenu';
import { brnMenuKeptEntries, brnMenuRetainedChanged } from './brn-menu-retained';
import { brnMenuInputStepped } from './brn-menu-virtual-input';

export function brnMenuFilterContext(direction: BrnTextDirection, context: BrnMenuContext): BrnFilterContext {
	return {
		autoHighlight: context.autoHighlight,
		keepHighlight: context.autoHighlight === 'always',
		highlightItemOnHover: context.highlightItemOnHover,
		loopFocus: context.loop !== 'stop',
		skipDisabled: context.skipDisabled,
		orientation: context.orientation,
		direction,
		limit: null,
		normalizeQuery: brnFilterTrimQuery,
		highlightFollows: 'position',
	};
}

function highlightAsked<Item>(ask: BrnMenuFocusAsk<Item> | null): BrnFilterEvent<Item> | null {
	if (ask === null) return null;
	switch (ask.command.type) {
		case 'focus-item': {
			return { type: 'highlight-requested', key: ask.command.item, reason: ask.reason };
		}
		case 'focus-popup': {
			return null;
		}
	}
}

function firstSought<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	context: BrnFilterContext,
): BrnFilterEvent<Item> | null {
	const filter = focus.filter;
	if (filter.kind !== 'open' || filter.highlight.kind === 'item' || !brnFilterAutoHighlights(filter, context)) {
		return null;
	}
	const first = brnFilterFirstHighlight(brnFilterVisibleEntries(filter, context.limit), context);
	return first.kind === 'item' ? { type: 'highlight-requested', key: first.key, reason: first.reason } : null;
}

function repeatsTheComposition<Item, Input>(
	{ draft, filter }: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuFilterEvent<Item>,
): boolean {
	if (draft.kind !== 'composed' || event.type !== 'input-edited' || event.composing) return false;
	return event.value === draft.text || event.value === brnFilterInputValue(filter);
}

function keyStepped<Item>(
	filter: BrnFilterState<Item>,
	event: BrnFilterEvent<Item>,
	unreachable: readonly Item[],
	context: BrnFilterContext,
): BrnFilterStep<Item> {
	if (filter.kind !== 'open' || unreachable.length === 0) return nextBrnFilterState(filter, event, context);
	const entries = filter.entries.map((entry) => ({
		...entry,
		disabled: unreachable.includes(entry.key) || (context.skipDisabled && entry.disabled),
	}));
	const step = nextBrnFilterState({ ...filter, entries }, event, { ...context, skipDisabled: true });
	const state = step.state.kind === 'destroyed' ? step.state : { ...step.state, entries: filter.entries };
	const highlighted = brnFilterHighlighted(filter);
	if (step.result.action === 'activate' && highlighted !== null && unreachable.includes(highlighted)) {
		return { state, commands: [], result: { action: 'block', preventDefault: true, stopPropagation: true } };
	}
	return { ...step, state };
}

function filterEventOf<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	ask: BrnMenuFocusAsk<Item> | null,
	context: BrnFilterContext,
	shown: readonly Item[],
): BrnFilterEvent<Item> | null {
	switch (event.type) {
		case 'filter': {
			return repeatsTheComposition(focus, event.event) ? null : brnMenuKeptEntries(event.event, shown);
		}
		case 'submenu-opened':
		case 'submenu-hidden': {
			return brnMenuRetainedChanged(focus.filter, event.item, shown);
		}
		case 'input-key-pressed': {
			return { type: 'key-pressed', press: event.press };
		}
		case 'input-rendered': {
			return focus.input === null || focus.input === event.input ? null : { type: 'input-blurred' };
		}
		case 'input-removed': {
			return focus.input === event.input ? { type: 'input-blurred' } : null;
		}
		case 'input-focused': {
			return { type: 'input-focused', from: event.from, refocus: focus.inputFocus === 'returning' };
		}
		case 'auto-highlight-changed': {
			return firstSought(focus, context);
		}
		case 'submenu-activated': {
			return { type: 'highlight-requested', key: null, reason: event.reason };
		}
		case 'submenu-entered': {
			return { type: 'highlight-requested', key: null, reason: 'none' };
		}
		case 'submenu-left': {
			const { item, reason } = event;
			return reason === 'keyboard' ? { type: 'highlight-requested', key: item, reason } : null;
		}
		case 'item-hidden':
		case 'item-unregistered': {
			return { type: 'item-removed', key: event.item };
		}
		case 'opened': {
			return {
				type: 'popup-opened',
				modality: event.input === 'keyboard' ? 'keyboard' : 'pointer',
				anchor: { kind: 'none' },
			};
		}
		case 'closed': {
			return { type: 'popup-closed' };
		}
		case 'hidden': {
			return { type: 'popup-hidden' };
		}
		case 'destroyed': {
			return { type: 'destroyed' };
		}
		case 'rendered':
		case 'key-moved':
		case 'submenu-key-closed':
		case 'typed':
		case 'rest-elapsed': {
			return highlightAsked(ask);
		}
		case 'item-registered':
		case 'opening':
		case 'popup-mounted':
		case 'item-focused':
		case 'item-blurred':
		case 'pointer-left-item':
		case 'trigger-pointer-left':
		case 'pointer-entered':
		case 'pointer-moved':
		case 'popup-pointer-moved':
		case 'popup-pointer-left':
		case 'submenu-pointer-entered':
		case 'submenu-closed':
		case 'focused-submenu-trigger-pointed':
		case 'popup-unmounted':
		case 'idle-elapsed':
		case 'focus-off-input':
		case 'input-focus-returned':
		case 'input-return-rendered':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return null;
		}
	}
}

function menuCommandOf<Item>(
	command: BrnFilterCommand<Item>,
	input: 'present' | 'missing',
): readonly BrnMenuStepCommand<Item>[] {
	switch (command.type) {
		case 'propose-value':
		case 'scroll-into-view': {
			return [{ type: 'filter', command }];
		}
		case 'focus-input': {
			return input === 'present' ? [{ type: 'return-focus' }] : [];
		}
		case 'release-item': {
			return [{ type: 'items-unhighlighted', items: [command.key], cause: 'moved-away' }];
		}
		case 'report-highlight':
		case 'activate-item': {
			return [];
		}
	}
}

function othersUnhighlighted<Item, Input>(
	before: BrnMenuVirtualFocus<Item, Input>,
	after: BrnFilterState<Item>,
	state: BrnMenuState<Item, Input>,
): readonly BrnMenuStepCommand<Item>[] {
	const item = brnFilterHighlighted(after);
	if (item === null || item === brnFilterHighlighted(before.filter) || state.kind === 'destroyed') return [];
	return brnMenuUnhighlighted(state, item);
}

export function brnMenuVirtualStepped<Item, Input>(
	before: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	step: BrnMenuStepped<Item, Input>,
	options: BrnMenuContext,
	direction: BrnTextDirection,
): BrnMenuStep<Item, Input> {
	const menuContext = brnMenuFilterContext(direction, options);
	const openSubmenu = brnMenuOpenSubmenu(before, event);
	const shownSubmenus = brnMenuShownSubmenus(before, event);
	const quiet = openSubmenu !== null && !brnMenuNewQuery(event);
	const context = quiet ? { ...menuContext, autoHighlight: false } : menuContext;
	const filterEvent = filterEventOf(before, event, step.focus, context, shownSubmenus);
	const input = brnMenuInputStepped(before, event, options, menuContext);
	if (filterEvent === null) {
		return withFocus(step, { ...input.focus, openSubmenu, shownSubmenus }, [...step.commands, ...input.commands]);
	}
	const unreachable = event.type === 'input-key-pressed' ? event.unreachable : [];
	const filtered = keyStepped(before.filter, filterEvent, unreachable, context);
	const present = before.input === null ? 'missing' : 'present';
	const asked = filtered.commands.flatMap((command) => menuCommandOf(command, present));
	const returns = asked.filter((command) => command.type === 'return-focus');
	const commands = [
		...input.commands,
		...returns,
		...step.commands,
		...othersUnhighlighted(before, filtered.state, step.state),
		...asked.filter((command) => command.type !== 'return-focus'),
		...returnAwaited(before.filter, filtered.state, event, options.reannounce),
	];
	const focus: BrnMenuVirtualFocus<Item, Input> = {
		...input.focus,
		filter: filtered.state,
		inputFocus: returns.length > 0 ? 'returning' : input.focus.inputFocus,
		openSubmenu,
		shownSubmenus,
	};
	return withFocus({ ...step, result: { ...step.result, key: filtered.result } }, focus, commands);
}

function returnAwaited<Item, Input>(
	before: BrnFilterState<Item>,
	after: BrnFilterState<Item>,
	event: BrnMenuEvent<Item, Input>,
	reannounce: BrnMenuReannounce,
): readonly BrnMenuStepCommand<Item>[] {
	if (reannounce === 'none' || event.type !== 'input-key-pressed' || !brnFilterIsArrowKey(event.press.key)) return [];
	const returned = brnFilterHighlighted(before) !== null && brnFilterHighlighted(after) === null;
	return returned ? [{ type: 'await-input-return' }] : [];
}

function withFocus<Item, Input>(
	step: BrnMenuStepped<Item, Input>,
	focus: BrnMenuVirtualFocus<Item, Input>,
	commands: readonly BrnMenuStepCommand<Item>[],
): BrnMenuStep<Item, Input> {
	const state = step.state.kind === 'destroyed' ? step.state : { ...step.state, focus };
	return { state, commands, result: step.result };
}
