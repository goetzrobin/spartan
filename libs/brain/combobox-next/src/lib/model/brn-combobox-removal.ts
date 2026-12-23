import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import { brnComboboxHighlightCommands } from './brn-combobox-highlight';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_STOPPED,
	type BrnComboboxChipsAround,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxEmptyValue, brnComboboxProposed } from './brn-combobox-selection';

import { brnComboboxValueIsEmpty } from './brn-combobox-query';
type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Commands<Key, Value, Cause> = readonly BrnComboboxCommand<Key, Value, Cause>[];

export function brnComboboxEscapedClosed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	cause: Cause,
): BrnComboboxStep<Key, Value, Cause> {
	const clearInput: Commands<Key, Value, Cause> = [
		{ type: 'propose-input-value', value: '', reason: 'escape-key', typed: false, cause },
	];
	if (brnComboboxValueIsEmpty(state.value)) {
		return state.inputValue === '' ? brnComboboxUnchanged(state) : brnComboboxStepped(state, clearInput);
	}
	const proposed = brnComboboxProposed(
		state,
		brnComboboxEmptyValue(state.value),
		{ reason: 'escape-key' },
		cause,
		clearInput,
	);
	return { ...proposed, result: { ...BRN_COMBOBOX_CONSUMED, preventDefault: false } };
}

function removedHighlighted<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	removed: Value,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	const highlight = brnComboboxHighlightOf(state);
	if (highlight.kind !== 'item') return false;
	const entry = state.entries.find((candidate) => candidate.key === highlight.key);
	return entry !== undefined && context.isItemEqualToValue(entry.value, removed);
}

export function brnComboboxChipRemovePressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'chip-remove-pressed' }>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const { index, modality, cause } = event;
	if (event.disabled || context.disabled || context.readOnly || state.value.kind !== 'multiple') {
		return brnComboboxUnchanged(state);
	}
	const removed = state.value.values[index];
	if (removed === undefined || index < 0) return brnComboboxUnchanged(state);
	const values = state.value.values.filter((_, at) => at !== index);
	const clears = state.kind === 'open' && removedHighlighted(state, removed, context);
	const cleared: Live<Key, Value, Cause> = clears ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	const highlight = brnComboboxHighlightCommands<Key, Value, Cause>(
		brnComboboxHighlightOf(state),
		brnComboboxHighlightOf(cleared),
		modality,
	);
	const proposed = brnComboboxProposed(
		cleared,
		{ kind: 'multiple', values },
		{ reason: 'chip-remove-press' },
		cause,
		highlight,
		[{ type: 'focus-input' }],
	);
	return { ...proposed, result: modality === 'keyboard' ? BRN_COMBOBOX_CONSUMED : BRN_COMBOBOX_STOPPED };
}

export function brnComboboxBackspaced<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	chips: BrnComboboxChipsAround,
	cause: Cause,
): BrnComboboxStep<Key, Value, Cause> | null {
	if (state.value.kind !== 'multiple' || state.inputValue !== '' || state.value.values.length === 0) return null;
	const cleared: Live<Key, Value, Cause> =
		state.kind === 'open' ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	const highlight = brnComboboxHighlightCommands<Key, Value, Cause>(
		brnComboboxHighlightOf(state),
		brnComboboxHighlightOf(cleared),
		'keyboard',
	);
	const rendered = chips.kind === 'inside' ? chips.count : 0;
	const removed = rendered > 0 ? rendered - 1 : state.value.values.length - 1;
	if (removed >= state.value.values.length) return null;
	const values = state.value.values.filter((_, index) => index !== removed);
	return brnComboboxProposed(cleared, { kind: 'multiple', values }, { reason: 'none' }, cause, highlight);
}
