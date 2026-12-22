import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import {
	brnComboboxInputHeld,
	brnComboboxLeftover,
	brnComboboxOpenedQuery,
	brnComboboxReopenedQuery,
	brnComboboxTextLeft,
} from './brn-combobox-closing-text';
import { brnComboboxRestingInputMode } from './brn-combobox-input-mode';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_NOT_PICKING,
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxLabelOf } from './brn-combobox-query';

function clearedInput<Key, Value, Cause>(): BrnComboboxCommand<Key, Value, Cause> {
	return { type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null };
}

export function brnComboboxPopupOpened<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'popup-opened' }>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnComboboxUnchanged(state);
		}
		case 'closed': {
			const held = brnComboboxInputHeld(state, event.inputValue, context);
			return brnComboboxSettled(
				state,
				{
					kind: 'open',
					entries: state.entries,
					value: state.value,
					inputValue: held.inputValue,
					inputMode: held.inputMode,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					highlight: BRN_LIST_NO_HIGHLIGHT,
					modality: event.modality,
					query: brnComboboxOpenedQuery(state, held.inputValue, context),
					opening: BRN_COMBOBOX_OPENING_SETTLED,
					pick: BRN_COMBOBOX_NOT_PICKING,
				},
				context,
				{ cause: 'opened', opening: state.opening, clearedBy: 'none' },
			);
		}
		case 'closing': {
			const held = { ...state, ...brnComboboxInputHeld(state, event.inputValue, context) };
			return brnComboboxSettled(
				state,
				{
					kind: 'open',
					entries: state.entries,
					value: state.value,
					inputValue: held.inputValue,
					inputMode: held.inputMode,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					highlight: state.opening === 'none' ? state.highlight : BRN_LIST_NO_HIGHLIGHT,
					modality: event.modality,
					query: brnComboboxReopenedQuery(held, state.inputValue, context),
					opening: BRN_COMBOBOX_OPENING_SETTLED,
					pick: BRN_COMBOBOX_NOT_PICKING,
				},
				context,
				state.opening === 'none'
					? BRN_COMBOBOX_LIST_SETTLE
					: { cause: 'opened', opening: state.opening, clearedBy: 'none' },
				brnComboboxLeftover(held, context) ? [clearedInput()] : [],
			);
		}
	}
}

export function brnComboboxPopupClosed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnComboboxUnchanged(state);
		}
		case 'open': {
			const clears =
				state.value.kind === 'multiple' && state.inputPlacement === 'beside-trigger' && state.inputValue !== '';
			const cleared: readonly BrnComboboxCommand<Key, Value, Cause>[] = clears ? [clearedInput()] : [];
			return brnComboboxStepped(
				{
					kind: 'closing',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					inputMode: state.inputMode,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					highlight: state.highlight,
					closeQuery: brnComboboxFilterQuery(state, context),
					text: brnComboboxTextLeft(state, context),
					opening: 'none',
				},
				cleared,
			);
		}
	}
}

export function brnComboboxResetInput<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): readonly BrnComboboxCommand<Key, Value, Cause>[] {
	const target = state.inputPlacement === 'in-popup' ? '' : brnComboboxLabelOf(state.value, context);
	if (state.inputValue === target) return [];
	return [
		{
			type: 'propose-input-value',
			value: target,
			reason: target === '' ? 'input-clear' : 'none',
			typed: false,
			cause: null,
		},
	];
}

export function brnComboboxPopupHidden<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnComboboxUnchanged(state);
		}
		case 'closing': {
			return brnComboboxSettled(
				state,
				{
					kind: 'closed',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					inputMode: brnComboboxRestingInputMode(state.inputPlacement, state.value, context),
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					opening: 'none',
				},
				context,
				BRN_COMBOBOX_LIST_SETTLE,
				brnComboboxResetInput<Key, Value, Cause>(state, context),
			);
		}
	}
}
