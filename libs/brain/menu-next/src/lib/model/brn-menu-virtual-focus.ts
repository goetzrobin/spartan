import type { BrnTextDirection } from '@spartan-ng/brain/core';
import {
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterEvent,
	brnFilterTrimQuery,
	nextBrnFilterState,
} from '@spartan-ng/brain/core/pure';
import type { BrnMenuFilterEvent, BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type {
	BrnMenuContext,
	BrnMenuEvent,
	BrnMenuFocusAsk,
	BrnMenuStep,
	BrnMenuStepCommand,
	BrnMenuStepped,
} from './brn-menu-model';

interface VirtualStep<Item, Input> {
	readonly focus: BrnMenuVirtualFocus<Item, Input>;
	readonly commands: readonly BrnMenuStepCommand<Item>[];
}

export function brnMenuFilterContext(direction: BrnTextDirection, context: BrnMenuContext): BrnFilterContext {
	return {
		autoHighlight: context.autoHighlight,
		keepHighlight: context.autoHighlight === 'always',
		highlightItemOnHover: context.highlightItemOnHover,
		loopFocus: context.loopFocus,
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

function filterEventOf<Item, Input>(
	event: BrnMenuEvent<Item, Input>,
	ask: BrnMenuFocusAsk<Item> | null,
): BrnFilterEvent<Item> | null {
	switch (event.type) {
		case 'filter': {
			return event.event;
		}
		case 'item-unregistered': {
			return { type: 'item-removed', key: event.item };
		}
		case 'opened': {
			return { type: 'popup-opened', modality: event.modality, anchor: { kind: 'none' } };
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
		case 'popup-unmounted':
		case 'idle-elapsed':
		case 'input-rendered':
		case 'input-removed':
		case 'input-focus-asked':
		case 'input-focus-returned':
		case 'items-changed':
		case 'content-mutated':
		case 'items-settled': {
			return null;
		}
	}
}

function itemsAwaited<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): VirtualStep<Item, Input> {
	switch (focus.rendering) {
		case 'pending': {
			return { focus, commands: [] };
		}
		case 'settled': {
			return { focus: { ...focus, rendering: 'pending' }, commands: [{ type: 'await-items' }] };
		}
	}
}

function itemsSettled<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): VirtualStep<Item, Input> {
	switch (focus.rendering) {
		case 'settled': {
			return { focus, commands: [] };
		}
		case 'pending': {
			return {
				focus: { ...focus, rendering: 'settled' },
				commands: [{ type: 'read-items' }, { type: 'write-input' }],
			};
		}
	}
}

function changesItems<Item>(event: BrnMenuFilterEvent<Item>): boolean {
	switch (event.type) {
		case 'item-registered':
		case 'composition-ended': {
			return true;
		}
		case 'input-edited': {
			return !event.composing;
		}
		case 'item-changed':
		case 'items-ordered':
		case 'items-input-changed':
		case 'group-registered':
		case 'group-removed':
		case 'matching-input-changed':
		case 'value-changed':
		case 'change-accepted':
		case 'key-pressed':
		case 'input-focused':
		case 'input-blurred':
		case 'input-pressed':
		case 'input-hovered':
		case 'list-pointed':
		case 'item-hovered':
		case 'items-left':
		case 'clear-pressed':
		case 'highlight-requested':
		case 'move-requested': {
			return false;
		}
	}
}

function inputStepped<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
): VirtualStep<Item, Input> {
	switch (event.type) {
		case 'input-rendered': {
			return { focus: { ...focus, input: event.input }, commands: [] };
		}
		case 'input-removed': {
			return { focus: focus.input === event.input ? { ...focus, input: null } : focus, commands: [] };
		}
		case 'input-focus-asked': {
			return { focus: { ...focus, inputFocus: 'returning' }, commands: [{ type: 'return-focus' }] };
		}
		case 'input-focus-returned': {
			return { focus: { ...focus, inputFocus: 'settled' }, commands: [] };
		}
		case 'items-changed': {
			return itemsAwaited(focus);
		}
		case 'content-mutated': {
			return { focus, commands: [{ type: 'read-items' }] };
		}
		case 'items-settled': {
			return itemsSettled(focus);
		}
		case 'filter': {
			return changesItems(event.event) ? itemsAwaited(focus) : { focus, commands: [] };
		}
		case 'item-registered':
		case 'item-unregistered':
		case 'opening':
		case 'popup-mounted':
		case 'rendered':
		case 'key-moved':
		case 'typed':
		case 'item-focused':
		case 'item-blurred':
		case 'pointer-left-item':
		case 'trigger-pointer-left':
		case 'pointer-entered':
		case 'pointer-moved':
		case 'popup-pointer-moved':
		case 'popup-pointer-left':
		case 'submenu-pointer-entered':
		case 'popup-unmounted':
		case 'rest-elapsed':
		case 'idle-elapsed':
		case 'opened':
		case 'closed':
		case 'hidden':
		case 'destroyed': {
			return { focus, commands: [] };
		}
	}
}

function menuCommandOf<Item>(command: BrnFilterCommand<Item>): readonly BrnMenuStepCommand<Item>[] {
	switch (command.type) {
		case 'propose-value':
		case 'scroll-into-view': {
			return [{ type: 'filter', command }];
		}
		case 'focus-input': {
			return [{ type: 'return-focus' }];
		}
		case 'report-highlight':
		case 'activate-item':
		case 'release-item': {
			return [];
		}
	}
}

export function brnMenuVirtualStepped<Item, Input>(
	before: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	step: BrnMenuStepped<Item, Input>,
	context: BrnFilterContext,
): BrnMenuStep<Item, Input> {
	const filterEvent = filterEventOf(event, step.focus);
	const input = inputStepped(before, event);
	if (filterEvent === null) return withFocus(step, input.focus, [...step.commands, ...input.commands]);
	const filtered = nextBrnFilterState(before.filter, filterEvent, context);
	const returns = filtered.commands.some((command) => command.type === 'focus-input');
	const focus: BrnMenuVirtualFocus<Item, Input> = {
		...input.focus,
		filter: filtered.state,
		inputFocus: returns ? 'returning' : input.focus.inputFocus,
	};
	const commands = [...step.commands, ...filtered.commands.flatMap(menuCommandOf), ...input.commands];
	return withFocus({ ...step, result: { ...step.result, key: filtered.result } }, focus, commands);
}

function withFocus<Item, Input>(
	step: BrnMenuStepped<Item, Input>,
	focus: BrnMenuVirtualFocus<Item, Input>,
	commands: readonly BrnMenuStepCommand<Item>[],
): BrnMenuStep<Item, Input> {
	const state = step.state.kind === 'destroyed' ? step.state : { ...step.state, focus };
	return { state, commands, result: step.result };
}
