import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { brnComboboxHighlightCommands } from './brn-combobox-highlight';
import { brnComboboxRestingInputMode } from './brn-combobox-input-mode';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxHighlightOf, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_NO_REQUEST,
	type BrnComboboxChangeReason,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEntry,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxPending,
	type BrnComboboxPickOutcome,
	type BrnComboboxPressRequest,
	type BrnComboboxProposal,
	brnComboboxRequesting,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxLabelOf, brnComboboxValues } from './brn-combobox-query';
import { brnComboboxSelectAllRoleOf, brnComboboxToggledValues } from './brn-combobox-select-all';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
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
	state: Live<Key, Value, Cause>,
	reason: BrnComboboxChangeReason,
	context: BrnComboboxContext<Key, Value>,
): Commands<Key, Value, Cause> {
	if (state.value.kind !== 'single' || state.inputPlacement === 'in-popup') return [];
	const label = brnComboboxLabelOf(state.value, context);
	return label === state.inputValue
		? []
		: [{ type: 'propose-input-value', value: label, reason, typed: false, cause: null }];
}

function committed<Key, Value, Cause>(
	before: Live<Key, Value, Cause>,
	value: BrnSelectedValue<Value>,
	proposal: BrnComboboxProposal,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const changed: Live<Key, Value, Cause> = { ...before, value, pending: { kind: 'none' } };
	const picked =
		proposal.reason === 'item-press' && changed.kind === 'open' ? picks<Key, Value, Cause>(proposal.outcome) : [];
	return brnComboboxSettled(before, changed, context, BRN_COMBOBOX_LIST_SETTLE, [
		...filled<Key, Value, Cause>(changed, proposal.reason, context),
		...picked,
	]);
}

export function brnComboboxPickOutcome<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxPickOutcome {
	switch (state.value.kind) {
		case 'single': {
			return 'close';
		}
		case 'multiple': {
			if (brnComboboxFilterQuery(state, context) === '') return 'keep';
			return state.inputPlacement === 'in-popup' ? 'clear-query' : 'close';
		}
	}
}

function picks<Key, Value, Cause>(outcome: BrnComboboxPickOutcome): Commands<Key, Value, Cause> {
	switch (outcome) {
		case 'clear-query': {
			return [{ type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null }];
		}
		case 'close':
		case 'keep': {
			return [];
		}
	}
}

function pickable<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxEntry<Key, Value> | null {
	const entry = state.entries.find((candidate) => candidate.key === key);
	if (entry === undefined || entry.disabled || context.readOnly || context.disabled) return null;
	return entry;
}

export function brnComboboxItemBlocked<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	return context.disabled || state.entries.some((candidate) => candidate.key === key && candidate.disabled);
}

function requestAfter<Key, Cause>(outcome: BrnComboboxPickOutcome, cause: Cause): BrnComboboxPressRequest<Key, Cause> {
	return outcome === 'close' ? { kind: 'item-press-close', cause } : BRN_COMBOBOX_NO_REQUEST;
}

function proposedOf<Value>(
	pending: Exclude<BrnComboboxPending<Value>, { readonly kind: 'none' }>,
): BrnSelectedValue<Value> {
	switch (pending.kind) {
		case 'proposed': {
			return pending.value;
		}
		case 'answered': {
			return pending.proposed;
		}
	}
}

function answeredBy<Value>(
	pending: BrnComboboxPending<Value>,
	written: BrnSelectedValue<Value>,
): BrnComboboxPending<Value> {
	switch (pending.kind) {
		case 'none': {
			return pending;
		}
		case 'proposed': {
			return { kind: 'answered', proposed: pending.value, written, proposal: pending.proposal };
		}
		case 'answered': {
			return { ...pending, written };
		}
	}
}

export function brnComboboxValueChanged<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (state.pending.kind !== 'none' && brnComboboxSameValue(proposedOf(state.pending), value, context)) {
		return committed(state, value, state.pending.proposal, context);
	}
	if (state.pending.kind === 'none' && brnComboboxSameValue(state.value, value, context)) {
		return brnComboboxUnchanged(state);
	}
	const pending = answeredBy(state.pending, value);
	const changed: Live<Key, Value, Cause> =
		state.kind === 'open'
			? { ...state, value, pending, highlight: BRN_LIST_NO_HIGHLIGHT }
			: { ...state, value, pending };
	const synced =
		context.inputValue.kind === 'given' || pending.kind !== 'none'
			? []
			: filled<Key, Value, Cause>(changed, 'none', context);
	return brnComboboxSettled(state, changed, context, BRN_COMBOBOX_LIST_SETTLE, synced);
}

function refused<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const dropped: Live<Key, Value, Cause> = { ...state, pending: { kind: 'none' } };
	return brnComboboxStepped(
		dropped,
		context.inputValue.kind === 'given' ? [] : filled<Key, Value, Cause>(dropped, 'none', context),
	);
}

export function brnComboboxValueSettled<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	taken: boolean,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.pending.kind) {
		case 'none': {
			return brnComboboxUnchanged(state);
		}
		case 'proposed': {
			if (taken) return committed(state, state.pending.value, state.pending.proposal, context);
			return refused(state, context);
		}
		case 'answered': {
			if (taken) return committed(state, state.pending.written, state.pending.proposal, context);
			return refused(state, context);
		}
	}
}

export function brnComboboxProposed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: BrnSelectedValue<Value>,
	proposal: BrnComboboxProposal,
	cause: Cause,
	before: Commands<Key, Value, Cause> = [],
	after: Commands<Key, Value, Cause> = [],
): BrnComboboxStep<Key, Value, Cause> {
	return brnComboboxStepped({ ...state, pending: { kind: 'proposed', proposal, value } }, [
		...before,
		{ type: 'propose-value', value, reason: proposal.reason, cause },
		...after,
	]);
}

export function brnComboboxItemPressed<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	key: Key,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const entry = pickable(state, key, context);
	if (entry === null) return brnComboboxUnchanged(state);
	const outcome = brnComboboxPickOutcome(state, context);
	const proposal: BrnComboboxProposal = { reason: 'item-press', outcome };
	const request = requestAfter<Key, Cause>(outcome, cause);
	switch (state.value.kind) {
		case 'single': {
			if (brnComboboxSelectAllRoleOf(entry) !== null) return brnComboboxUnchanged(state);
			const step = brnComboboxProposed(state, { kind: 'single', value: entry.value }, proposal, cause);
			return brnComboboxRequesting(step, request);
		}
		case 'multiple': {
			const values = state.value.values;
			const next = brnComboboxToggledValues(state, entry, values, context);
			if (next.length === values.length && next.every((value, at) => value === values[at]))
				return brnComboboxUnchanged(state);
			const step = brnComboboxProposed(state, { kind: 'multiple', values: next }, proposal, cause);
			return brnComboboxRequesting(step, request);
		}
	}
}

export function brnComboboxClearPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly) return brnComboboxUnchanged(state);
	const cleared: Live<Key, Value, Cause> =
		state.kind === 'open' ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT } : state;
	return brnComboboxProposed(
		cleared,
		brnComboboxEmptyValue(state.value),
		{ reason: 'clear-press' },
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

export function brnComboboxModeChanged<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const inputMode = brnComboboxRestingInputMode(state.inputPlacement, value, context);
	const changed: Live<Key, Value, Cause> = { ...state, value, pending: { kind: 'none' }, inputMode };
	const input: Commands<Key, Value, Cause> =
		value.kind === 'multiple' && state.inputValue !== ''
			? [{ type: 'propose-input-value', value: '', reason: 'none', typed: false, cause: null }]
			: filled<Key, Value, Cause>(changed, 'none', context);
	return brnComboboxSettled(state, changed, context, BRN_COMBOBOX_LIST_SETTLE, input);
}
