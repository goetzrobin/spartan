import { BRN_LIST_NO_HIGHLIGHT, type BrnPressInput } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import { brnComboboxRestingInputMode } from './brn-combobox-input-mode';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxLabelOf } from './brn-combobox-query';

export function brnComboboxOpenModality(input: BrnPressInput | null): BrnFilterModality {
	return input === 'keyboard' || input === null ? 'keyboard' : 'pointer';
}

export function brnComboboxPopupOpened<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
	modality: BrnFilterModality,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnComboboxUnchanged(state);
		}
		case 'closed': {
			return brnComboboxSettled(
				state,
				{
					kind: 'open',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					inputMode: state.inputMode,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					autofill: state.autofill,
					highlight: BRN_LIST_NO_HIGHLIGHT,
					modality,
					opening: BRN_COMBOBOX_OPENING_SETTLED,
				},
				context,
				{ cause: 'opened', opening: state.opening, clearedBy: 'none' },
			);
		}
		case 'closing': {
			return brnComboboxSettled(
				state,
				{
					kind: 'open',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					inputMode: state.inputMode,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					autofill: state.autofill,
					highlight: state.opening === 'none' ? state.highlight : BRN_LIST_NO_HIGHLIGHT,
					modality,
					opening: BRN_COMBOBOX_OPENING_SETTLED,
				},
				context,
				state.opening === 'none'
					? BRN_COMBOBOX_LIST_SETTLE
					: { cause: 'opened', opening: state.opening, clearedBy: 'none' },
			);
		}
	}
}

export function brnComboboxPopupClosed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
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
			const cleared: readonly BrnComboboxCommand<Key, Value, Cause>[] = clears
				? [{ type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null }]
				: [];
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
					autofill: state.autofill,
					highlight: state.highlight,
					closeQuery: brnComboboxFilterQuery(state, context),
					opening: 'none',
				},
				cleared,
			);
		}
	}
}

export function brnComboboxResetInput<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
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
	state: BrnComboboxLive<Key, Value>,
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
