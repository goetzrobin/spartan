import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { brnComboboxHighlightCommands } from './brn-combobox-highlight';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxHighlightOf, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_NO_REQUEST,
	type BrnComboboxChangeReason,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEntry,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxPending,
	type BrnComboboxRequest,
	type BrnComboboxStep,
	type BrnComboboxValueReason,
	brnComboboxRequesting,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxLabelOf, brnComboboxValues } from './brn-combobox-query';

type Live<Key, Value> = BrnComboboxLive<Key, Value>;
type Commands<Key, Value, Cause> = readonly BrnComboboxCommand<Key, Value, Cause>[];

export function brnComboboxEmptyValue<Value>(value: BrnSelectedValue<Value>): BrnSelectedValue<Value> {
	return value.kind === 'single' ? { kind: 'single', value: null } : { kind: 'multiple', values: [] };
}

export function brnComboboxSameValue<Key, Value>(
	a: BrnSelectedValue<Value>,
	b: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	const left = brnComboboxValues(a);
	const right = brnComboboxValues(b);
	return (
		a.kind === b.kind &&
		left.length === right.length &&
		left.every((value, index) => {
			const other = right[index];
			return other !== undefined && context.isItemEqualToValue(value, other);
		})
	);
}

export function brnComboboxValueIsEmpty<Value>(value: BrnSelectedValue<Value>): boolean {
	return value.kind === 'single' ? value.value === null : value.values.length === 0;
}

function filled<Key, Value, Cause>(
	state: Live<Key, Value>,
	reason: BrnComboboxChangeReason,
	context: BrnComboboxContext<Key, Value>,
): Commands<Key, Value, Cause> {
	if (state.value.kind !== 'single' || context.inputInsidePopup) return [];
	const label = brnComboboxLabelOf(state.value, context);
	return label === state.inputValue
		? []
		: [{ type: 'propose-input-value', value: label, reason, typed: false, cause: null }];
}

function committed<Key, Value, Cause>(
	before: Live<Key, Value>,
	value: BrnSelectedValue<Value>,
	reason: BrnComboboxChangeReason,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const changed: Live<Key, Value> = { ...before, value, pending: { kind: 'none' } };
	const picked = reason === 'item-press' && changed.kind === 'open' ? picks<Key, Value, Cause>(changed, context) : [];
	return brnComboboxSettled(before, changed, context, BRN_COMBOBOX_LIST_SETTLE, [
		...filled<Key, Value, Cause>(changed, reason, context),
		...picked,
	]);
}

function picks<Key, Value, Cause>(
	state: Live<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): Commands<Key, Value, Cause> {
	const clears =
		state.value.kind === 'multiple' && context.inputInsidePopup && brnComboboxFilterQuery(state, context) !== '';
	return clears ? [{ type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null }] : [];
}

function pickCloses<Key, Value>(state: BrnComboboxOpen<Key, Value>, context: BrnComboboxContext<Key, Value>): boolean {
	switch (state.value.kind) {
		case 'single': {
			return true;
		}
		case 'multiple': {
			return !context.inputInsidePopup && brnComboboxFilterQuery(state, context) !== '';
		}
	}
}

function pickable<Key, Value>(
	state: BrnComboboxOpen<Key, Value>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxEntry<Key, Value> | null {
	const entry = state.entries.find((candidate) => candidate.key === key);
	if (entry === undefined || entry.disabled || context.readOnly || context.disabled) return null;
	return entry;
}

export function brnComboboxPickRequest<Key, Value>(
	state: BrnComboboxOpen<Key, Value>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxRequest {
	if (pickable(state, key, context) === null || !pickCloses(state, context)) return BRN_COMBOBOX_NO_REQUEST;
	return { kind: 'close', reason: 'item-press' };
}

export function brnComboboxValueChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const answered = state.pending.kind === 'proposed' && brnComboboxSameValue(state.pending.value, value, context);
	if (answered) return committed(state, value, state.pending.reason, context);
	switch (state.pending.kind) {
		case 'proposed':
		case 'none': {
			const pending: BrnComboboxPending<Value> =
				state.pending.kind === 'proposed' ? { ...state.pending, value } : state.pending;
			const changed: Live<Key, Value> =
				state.kind === 'open'
					? { ...state, value, pending, highlight: BRN_LIST_NO_HIGHLIGHT }
					: { ...state, value, pending };
			const synced = context.inputValueGiven ? [] : filled<Key, Value, Cause>(changed, 'none', context);
			return brnComboboxSettled(state, changed, context, BRN_COMBOBOX_LIST_SETTLE, synced);
		}
	}
}

export function brnComboboxValueSettled<Key, Value, Cause>(
	state: Live<Key, Value>,
	taken: boolean,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.pending.kind) {
		case 'none': {
			return brnComboboxUnchanged(state);
		}
		case 'proposed': {
			if (taken) return committed(state, state.pending.value, state.pending.reason, context);
			return brnComboboxStepped({ ...state, pending: { kind: 'none' } });
		}
	}
}

export function brnComboboxProposed<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: BrnSelectedValue<Value>,
	reason: BrnComboboxValueReason,
	cause: Cause,
	before: Commands<Key, Value, Cause> = [],
	after: Commands<Key, Value, Cause> = [],
): BrnComboboxStep<Key, Value, Cause> {
	return brnComboboxStepped({ ...state, pending: { kind: 'proposed', reason, value } }, [
		...before,
		{ type: 'propose-value', value, reason, cause },
		...after,
	]);
}

export function brnComboboxItemPressed<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value>,
	key: Key,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const entry = pickable(state, key, context);
	if (entry === null) return brnComboboxUnchanged(state);
	const request = brnComboboxPickRequest(state, key, context);
	switch (state.value.kind) {
		case 'single': {
			const step = brnComboboxProposed(state, { kind: 'single', value: entry.value }, 'item-press', cause);
			return brnComboboxRequesting(step, request);
		}
		case 'multiple': {
			const values = state.value.values;
			const chosen = values.some((value) => context.isItemEqualToValue(entry.value, value));
			const next = chosen
				? values.filter((value) => !context.isItemEqualToValue(entry.value, value))
				: [...values, entry.value];
			const step = brnComboboxProposed(state, { kind: 'multiple', values: next }, 'item-press', cause);
			return brnComboboxRequesting(step, request);
		}
	}
}

export function brnComboboxClearPressed<Key, Value, Cause>(
	state: Live<Key, Value>,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly) return brnComboboxUnchanged(state);
	const cleared: Live<Key, Value> = state.kind === 'open' ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	return brnComboboxProposed(
		cleared,
		brnComboboxEmptyValue(state.value),
		'clear-press',
		cause,
		[
			...brnComboboxHighlightCommands<Key, Value, Cause>(
				brnComboboxHighlightOf(state),
				brnComboboxHighlightOf(cleared),
				'pointer',
			),
			{ type: 'propose-input-value', value: '', reason: 'clear-press', typed: false, cause },
		],
		[{ type: 'focus-input' }],
	);
}

export function brnComboboxEscapedClosed<Key, Value, Cause>(
	state: Live<Key, Value>,
	cause: Cause,
): BrnComboboxStep<Key, Value, Cause> {
	const clearInput: Commands<Key, Value, Cause> = [
		{ type: 'propose-input-value', value: '', reason: 'escape-key', typed: false, cause },
	];
	if (brnComboboxValueIsEmpty(state.value)) {
		return state.inputValue === '' ? brnComboboxUnchanged(state) : brnComboboxStepped(state, clearInput);
	}
	const proposed = brnComboboxProposed(state, brnComboboxEmptyValue(state.value), 'escape-key', cause, clearInput);
	return { ...proposed, result: { ...BRN_COMBOBOX_CONSUMED, preventDefault: false } };
}

function removedHighlighted<Key, Value>(
	state: Live<Key, Value>,
	removed: Value,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	const highlight = brnComboboxHighlightOf(state);
	if (highlight.kind !== 'item') return false;
	const entry = state.entries.find((candidate) => candidate.key === highlight.key);
	return entry !== undefined && context.isItemEqualToValue(entry.value, removed);
}

export function brnComboboxChipRemovePressed<Key, Value, Cause>(
	state: Live<Key, Value>,
	index: number,
	modality: BrnFilterModality,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.value.kind !== 'multiple') return brnComboboxUnchanged(state);
	const removed = state.value.values[index];
	if (removed === undefined || index < 0) return brnComboboxUnchanged(state);
	const values = state.value.values.filter((_, at) => at !== index);
	const clears = state.kind === 'open' && removedHighlighted(state, removed, context);
	const cleared: Live<Key, Value> = clears ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	const highlight = brnComboboxHighlightCommands<Key, Value, Cause>(
		brnComboboxHighlightOf(state),
		brnComboboxHighlightOf(cleared),
		modality,
	);
	return brnComboboxProposed(cleared, { kind: 'multiple', values }, 'chip-remove-press', cause, highlight, [
		{ type: 'focus-input' },
	]);
}

export function brnComboboxBackspaced<Key, Value, Cause>(
	state: Live<Key, Value>,
	cause: Cause,
): BrnComboboxStep<Key, Value, Cause> | null {
	if (state.value.kind !== 'multiple' || state.inputValue !== '' || state.value.values.length === 0) return null;
	const cleared: Live<Key, Value> = state.kind === 'open' ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	const highlight = brnComboboxHighlightCommands<Key, Value, Cause>(
		brnComboboxHighlightOf(state),
		brnComboboxHighlightOf(cleared),
		'keyboard',
	);
	const values = state.value.values.slice(0, -1);
	return brnComboboxProposed(cleared, { kind: 'multiple', values }, 'none', cause, highlight);
}

export function brnComboboxModeChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const changed: Live<Key, Value> = { ...state, value, pending: { kind: 'none' }, query: 'label' };
	const input: Commands<Key, Value, Cause> =
		value.kind === 'multiple' && state.inputValue !== ''
			? [{ type: 'propose-input-value', value: '', reason: 'none', typed: false, cause: null }]
			: filled<Key, Value, Cause>(changed, 'none', context);
	return brnComboboxSettled(state, changed, context, BRN_COMBOBOX_LIST_SETTLE, input);
}
