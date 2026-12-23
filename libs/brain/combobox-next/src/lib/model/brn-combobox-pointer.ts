import type { BrnPointerType } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import type { BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxContext,
	type BrnComboboxEvent,
	type BrnComboboxOpen,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxRenderedOf } from './brn-combobox-query';
import { brnComboboxTypingSettled } from './brn-combobox-typing';

type Open<Key, Value, Cause> = BrnComboboxOpen<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

export function brnComboboxHovered<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'item-hovered' }>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!event.moved) return brnComboboxUnchanged(state);
	const pointed: Open<Key, Value, Cause> = { ...state, modality: 'pointer' };
	if (!context.highlightItemOnHover) return brnComboboxStepped(pointed);
	const highlight = brnListHighlightOf(brnComboboxRenderedOf(state, context), event.key, 'pointer');
	if (highlight.kind === 'none') return brnComboboxStepped(pointed);
	const taken: Open<Key, Value, Cause> = {
		...pointed,
		highlight,
		opening: BRN_COMBOBOX_OPENING_SETTLED,
		typing: brnComboboxTypingSettled(state.typing),
	};
	return brnComboboxSettled(state, taken, context, BRN_COMBOBOX_LIST_SETTLE);
}

function leftList(pointerType: BrnPointerType, to: BrnFilterPointerExit): boolean {
	return pointerType !== 'touch' && to === 'outside';
}

function hoverOwnsHighlight<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	return (
		state.modality === 'pointer' &&
		state.highlight.kind === 'item' &&
		context.highlightItemOnHover &&
		!context.keepHighlight
	);
}

export function brnComboboxPointerLeft<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'items-left' }>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!leftList(event.pointerType, event.to)) return brnComboboxUnchanged(state);
	if (!hoverOwnsHighlight(state, context)) return brnComboboxUnchanged(state);
	return brnComboboxSettled(state, { ...state, highlight: BRN_LIST_NO_HIGHLIGHT }, context, {
		cause: 'list',
		opening: 'none',
		clearedBy: 'pointer',
	});
}
