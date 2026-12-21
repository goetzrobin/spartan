import { brnAutocompleteValueOwner } from './brn-autocomplete-hidden-input';
import {
	BRN_AUTOCOMPLETE_NO_SUBMIT,
	type BrnAutocompleteCommand,
	type BrnAutocompleteLive,
	type BrnAutocompleteStep,
	type BrnAutocompleteSubmit,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';

export interface BrnAutocompleteSubmitting<Key, Cause> {
	readonly submit: BrnAutocompleteSubmit;
	readonly commands: readonly BrnAutocompleteCommand<Key, Cause>[];
}

export function brnAutocompleteSubmitting<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	value: string,
): BrnAutocompleteSubmitting<Key, Cause> {
	const owner = brnAutocompleteValueOwner(state);
	switch (owner) {
		case 'visible-input': {
			return {
				submit: BRN_AUTOCOMPLETE_NO_SUBMIT,
				commands: [{ type: 'request-submit', value, through: owner }],
			};
		}
		case 'hidden-input': {
			return { submit: { kind: 'awaiting-render', value }, commands: [{ type: 'await-submit-render' }] };
		}
	}
}

export function brnAutocompleteSubmitAfter<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	value: string,
): BrnAutocompleteSubmitting<Key, Cause> {
	const none: BrnAutocompleteSubmitting<Key, Cause> = { submit: BRN_AUTOCOMPLETE_NO_SUBMIT, commands: [] };
	switch (state.submit.kind) {
		case 'idle': {
			return none;
		}
		case 'awaiting-value': {
			return state.submit.value === value ? brnAutocompleteSubmitting(state, value) : none;
		}
		case 'awaiting-render': {
			return state.submit.value === value ? { submit: state.submit, commands: [] } : none;
		}
	}
}

export function brnAutocompleteValueTaken<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	value: string,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (state.value !== value) return brnAutocompleteStepped(state);
	const submitting = brnAutocompleteSubmitAfter<Key, Value, Cause>(state, value);
	return submitting.submit === state.submit && submitting.commands.length === 0
		? brnAutocompleteStepped(state)
		: brnAutocompleteStepped({ ...state, submit: submitting.submit }, submitting.commands);
}

export function brnAutocompleteSubmitRendered<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (state.submit.kind) {
		case 'idle':
		case 'awaiting-value': {
			return brnAutocompleteStepped(state);
		}
		case 'awaiting-render': {
			return brnAutocompleteStepped<Key, Value, Cause>({ ...state, submit: BRN_AUTOCOMPLETE_NO_SUBMIT }, [
				{ type: 'request-submit', value: state.submit.value, through: 'hidden-input' },
			]);
		}
	}
}
