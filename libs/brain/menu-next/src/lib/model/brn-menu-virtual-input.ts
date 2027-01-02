import { type BrnFilterContext, brnFilterHighlighted } from '@spartan-ng/brain/core/pure';
import { brnMenuPopupFocus } from './brn-menu-context';
import type { BrnMenuFilterEvent, BrnMenuInputDraft, BrnMenuVirtualFocus } from './brn-menu-focus-state';
import type { BrnMenuContext, BrnMenuEvent, BrnMenuFocusOffInput, BrnMenuStepCommand } from './brn-menu-model';
import { brnMenuMoveAfterClose } from './brn-menu-navigation';
import { brnMenuClosedByHighlight } from './brn-menu-open-submenu';

export interface BrnMenuVirtualStep<Item, Input> {
	readonly focus: BrnMenuVirtualFocus<Item, Input>;
	readonly commands: readonly BrnMenuStepCommand<Item>[];
}

const COMMITTED: BrnMenuInputDraft = { kind: 'committed' };

function itemsAwaited<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): BrnMenuVirtualStep<Item, Input> {
	switch (focus.rendering) {
		case 'pending': {
			return { focus, commands: [] };
		}
		case 'settled': {
			return { focus: { ...focus, rendering: 'pending' }, commands: [{ type: 'await-items' }] };
		}
	}
}

function itemsSettled<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): BrnMenuVirtualStep<Item, Input> {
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
		case 'matching-input-changed':
		case 'value-changed':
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
		case 'change-accepted':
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

function without<Item>(items: readonly Item[], item: Item): readonly Item[] {
	return items.includes(item) ? items.filter((other) => other !== item) : items;
}

function compositionForgotten<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): BrnMenuVirtualFocus<Item, Input> {
	return focus.draft.kind === 'composed' ? { ...focus, draft: COMMITTED } : focus;
}

function compositionEmptied<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): BrnMenuVirtualFocus<Item, Input> {
	return focus.draft.kind === 'composed' ? { ...focus, draft: { kind: 'composed', text: '' } } : focus;
}

function filterEdited<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuFilterEvent<Item>,
): BrnMenuVirtualFocus<Item, Input> {
	switch (event.type) {
		case 'item-registered': {
			return { ...focus, hidden: without(focus.hidden, event.entry.key) };
		}
		case 'input-edited': {
			return { ...focus, draft: event.composing ? { kind: 'composing', text: event.value } : COMMITTED };
		}
		case 'input-pressed':
		case 'clear-pressed': {
			return compositionForgotten(focus);
		}
		case 'value-changed': {
			return event.value === '' ? compositionEmptied(focus) : focus;
		}
		case 'composition-ended': {
			return { ...focus, draft: focus.filter.kind === 'open' ? { kind: 'composed', text: event.value } : COMMITTED };
		}
		case 'item-changed':
		case 'items-ordered':
		case 'items-input-changed':
		case 'group-registered':
		case 'group-removed':
		case 'matching-input-changed':
		case 'change-accepted':
		case 'input-blurred':
		case 'input-hovered':
		case 'list-pointed':
		case 'item-hovered':
		case 'items-left':
		case 'highlight-requested':
		case 'move-requested': {
			return focus;
		}
	}
}

function returnsToInput<Item, Input>(
	via: BrnMenuFocusOffInput,
	focus: BrnMenuVirtualFocus<Item, Input>,
	options: BrnMenuContext,
): boolean {
	switch (via) {
		case 'popup-focused': {
			return focus.filter.kind === 'open' && brnMenuPopupFocus(options.hasList, focus.openedWith) === 'to-input';
		}
		case 'pointer-moved': {
			return focus.filter.kind === 'open' && !options.disabled;
		}
		case 'close-key':
		case 'list-key':
		case 'trigger-key':
		case 'parent-input-key': {
			return true;
		}
	}
}

function brnMenuInputBlurred<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuFilterEvent<Item>,
): BrnMenuVirtualFocus<Item, Input> {
	return event.type === 'input-blurred' && focus.inputHolds ? { ...focus, inputHolds: false } : focus;
}

function focusReturned<Item, Input>(focus: BrnMenuVirtualFocus<Item, Input>): BrnMenuVirtualStep<Item, Input> {
	if (focus.input === null) return { focus, commands: [] };
	return { focus: { ...focus, inputFocus: 'returning' }, commands: [{ type: 'return-focus' }] };
}

/** What an event does to the input of a filterable menu, its draft, and the reading of the items. */
export function brnMenuInputStepped<Item, Input>(
	focus: BrnMenuVirtualFocus<Item, Input>,
	event: BrnMenuEvent<Item, Input>,
	options: BrnMenuContext,
	context: BrnFilterContext,
): BrnMenuVirtualStep<Item, Input> {
	switch (event.type) {
		case 'submenu-key-closed': {
			const moves = brnMenuMoveAfterClose(event.key, context.orientation, context.direction === 'rtl') !== null;
			return moves && event.focus === 'inside' && focus.filter.kind === 'open'
				? focusReturned(focus)
				: { focus, commands: [] };
		}
		case 'input-rendered': {
			return { focus: { ...focus, input: event.input }, commands: [] };
		}
		case 'input-removed': {
			const removed = focus.input === event.input;
			return { focus: removed ? { ...focus, input: null, draft: COMMITTED, inputHolds: false } : focus, commands: [] };
		}
		case 'input-key-pressed': {
			return { focus: event.press.composing ? focus : compositionForgotten(focus), commands: [] };
		}
		case 'opened': {
			return { focus: { ...focus, openedWith: event.input }, commands: [] };
		}
		case 'closed': {
			return { focus: { ...compositionForgotten(focus), openedWith: null }, commands: [] };
		}
		case 'focus-off-input': {
			return returnsToInput(event.via, focus, options) ? focusReturned(focus) : { focus, commands: [] };
		}
		case 'submenu-closed': {
			const returns = event.focus === 'inside' && brnMenuClosedByHighlight(event.by) && focus.filter.kind === 'open';
			return returns ? focusReturned(focus) : { focus, commands: [] };
		}
		case 'submenu-left':
		case 'focused-submenu-trigger-pointed': {
			return focus.filter.kind === 'open' ? focusReturned(focus) : { focus, commands: [] };
		}
		case 'input-return-rendered': {
			const returns = focus.inputHolds && brnFilterHighlighted(focus.filter) === null && focus.input !== null;
			if (!returns) return { focus, commands: [] };
			return { focus: { ...focus, inputFocus: 'returning' }, commands: [{ type: 'reannounce-input' }] };
		}
		case 'input-focus-returned': {
			return { focus: { ...focus, inputFocus: 'settled' }, commands: [] };
		}
		case 'item-hidden': {
			return { focus: { ...focus, hidden: [...without(focus.hidden, event.item), event.item] }, commands: [] };
		}
		case 'item-unregistered': {
			return { focus: { ...focus, hidden: without(focus.hidden, event.item) }, commands: [] };
		}
		case 'hidden': {
			return { focus: { ...focus, draft: COMMITTED }, commands: [] };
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
		case 'input-focused': {
			return { focus: focus.inputHolds ? focus : { ...focus, inputHolds: true }, commands: [] };
		}
		case 'filter': {
			const edited = brnMenuInputBlurred(filterEdited(focus, event.event), event.event);
			return changesItems(event.event) ? itemsAwaited(edited) : { focus: edited, commands: [] };
		}
		case 'item-registered':
		case 'auto-highlight-changed':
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
		case 'submenu-activated':
		case 'submenu-opened':
		case 'submenu-hidden':
		case 'submenu-entered':
		case 'popup-unmounted':
		case 'rest-elapsed':
		case 'idle-elapsed':
		case 'destroyed': {
			return { focus, commands: [] };
		}
	}
}
