import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxSettled } from './brn-combobox-list';
import {
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxLabelOf } from './brn-combobox-query';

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
					result: state.result,
					query: state.query,
					pending: state.pending,
					highlight: BRN_LIST_NO_HIGHLIGHT,
					modality,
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
					result: state.result,
					query: state.query,
					pending: state.pending,
					highlight: state.highlight,
					modality,
				},
				context,
				BRN_COMBOBOX_LIST_SETTLE,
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
			const clears = state.value.kind === 'multiple' && !context.inputInsidePopup && state.inputValue !== '';
			const cleared: readonly BrnComboboxCommand<Key, Value, Cause>[] = clears
				? [{ type: 'propose-input-value', value: '', reason: 'input-clear', cause: null }]
				: [];
			return brnComboboxStepped(
				{
					kind: 'closing',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					result: state.result,
					query: state.query,
					pending: state.pending,
					highlight: state.highlight,
					closeQuery: brnComboboxFilterQuery(state, context),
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
	const target = context.inputInsidePopup ? '' : brnComboboxLabelOf(state.value, context);
	if (state.inputValue === target) return [];
	return [{ type: 'propose-input-value', value: target, reason: target === '' ? 'input-clear' : 'none', cause: null }];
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
					result: state.result,
					query: 'label',
					pending: state.pending,
					opening: 'none',
				},
				context,
				BRN_COMBOBOX_LIST_SETTLE,
				brnComboboxResetInput<Key, Value, Cause>(state, context),
			);
		}
	}
}
