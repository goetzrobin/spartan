import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import { brnAutocompleteSettled } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_NOT_CLICKING,
	BRN_AUTOCOMPLETE_OPENING_SETTLED,
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteContext,
	type BrnAutocompleteLive,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { brnAutocompleteReindexFlushed } from './brn-autocomplete-reindex';
import { BRN_AUTOCOMPLETE_LIST_SETTLE } from './brn-autocomplete-settle';

function base<Key, Value, Cause>(state: BrnAutocompleteLive<Key, Value, Cause>) {
	return {
		entries: state.entries,
		value: state.value,
		completion: state.completion,
		typing: state.typing,
		submit: state.submit,
		inputPlacement: state.inputPlacement,
	};
}

export function brnAutocompletePopupOpened<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	modality: BrnFilterModality,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnAutocompleteStepped(state);
		}
		case 'closed': {
			return brnAutocompleteSettled(
				state,
				{
					kind: 'open',
					...base(state),
					highlight: BRN_LIST_NO_HIGHLIGHT,
					modality,
					opening: BRN_AUTOCOMPLETE_OPENING_SETTLED,
					pick: BRN_AUTOCOMPLETE_NOT_CLICKING,
					reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
					origin: 'auto',
				},
				context,
				{ cause: 'opened', opening: state.opening, clearedBy: 'none', movedBy: 'user' },
			);
		}
		case 'closing': {
			return brnAutocompleteSettled(
				state,
				{
					kind: 'open',
					...base(state),
					highlight: state.highlight,
					modality,
					opening: BRN_AUTOCOMPLETE_OPENING_SETTLED,
					pick: BRN_AUTOCOMPLETE_NOT_CLICKING,
					reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
					origin: state.origin,
				},
				context,
				BRN_AUTOCOMPLETE_LIST_SETTLE,
			);
		}
	}
}

export function brnAutocompletePopupClosed<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnAutocompleteStepped(state);
		}
		case 'open': {
			return brnAutocompleteStepped(
				{ kind: 'closing', ...base(state), typing: 'idle', highlight: state.highlight, origin: state.origin },
				brnAutocompleteReindexFlushed(state.reindex, state.highlight),
			);
		}
	}
}

export function brnAutocompletePopupHidden<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnAutocompleteStepped(state);
		}
		case 'closing': {
			return brnAutocompleteStepped(
				{ kind: 'closed', ...base(state), completion: '', opening: 'none' },
				brnListHighlightCommands(state.highlight, BRN_LIST_NO_HIGHLIGHT, 'none'),
			);
		}
	}
}
