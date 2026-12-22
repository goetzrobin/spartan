import { brnComboboxInputModeAfter } from './brn-combobox-input-mode';
import type {
	BrnComboboxClosingText,
	BrnComboboxContext,
	BrnComboboxGivenInput,
	BrnComboboxLive,
	BrnComboboxOpen,
	BrnComboboxQueryEdit,
} from './brn-combobox-model';
import { brnComboboxLabelOf } from './brn-combobox-query';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Closing<Key, Value, Cause> = Extract<Live<Key, Value, Cause>, { readonly kind: 'closing' }>;

export function brnComboboxShowsLabel<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	const label = context.normalizeQuery(brnComboboxLabelOf(state.value, context));
	return label !== '' && context.textEquals(label, context.normalizeQuery(text));
}

export function brnComboboxTyping<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): Live<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed': {
			return state;
		}
		case 'open': {
			return context.normalizeQuery(text) === '' ? state : { ...state, query: 'changed' };
		}
		case 'closing': {
			return { ...state, text: { kind: 'typed' } };
		}
	}
}

export function brnComboboxInputHeld<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	given: BrnComboboxGivenInput,
	context: BrnComboboxContext<Key, Value>,
): Pick<Live<Key, Value, Cause>, 'inputValue' | 'inputMode'> {
	const kept = { inputValue: state.inputValue, inputMode: state.inputMode };
	switch (given.kind) {
		case 'own': {
			return kept;
		}
		case 'given': {
			if (given.value === state.inputValue) return kept;
			return {
				inputValue: given.value,
				inputMode: brnComboboxInputModeAfter(state, given.value, 'none', false, context),
			};
		}
	}
}

export function brnComboboxTextLeft<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxClosingText {
	switch (state.query) {
		case 'untouched': {
			return { kind: 'untouched' };
		}
		case 'changed': {
			return { kind: 'left', text: context.normalizeQuery(state.inputValue) };
		}
	}
}

export function brnComboboxLeftover<Key, Value, Cause>(
	state: Closing<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	switch (state.text.kind) {
		case 'untouched':
		case 'typed': {
			return false;
		}
		case 'left': {
			if (state.inputPlacement !== 'in-popup' || state.inputValue === '') return false;
			return (
				context.normalizeQuery(state.inputValue) === state.text.text ||
				state.inputValue === brnComboboxLabelOf(state.value, context)
			);
		}
	}
}

export function brnComboboxOpenedQuery<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	inputValue: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxQueryEdit {
	const kept = inputValue === state.inputValue || context.normalizeQuery(inputValue) === '';
	return kept || brnComboboxShowsLabel(state, inputValue, context) ? 'untouched' : 'changed';
}

export function brnComboboxReopenedQuery<Key, Value, Cause>(
	state: Closing<Key, Value, Cause>,
	before: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxQueryEdit {
	switch (state.text.kind) {
		case 'untouched': {
			return brnComboboxOpenedQuery({ ...state, inputValue: before }, state.inputValue, context);
		}
		case 'typed': {
			return 'changed';
		}
		case 'left': {
			const gone = brnComboboxLeftover(state, context) || state.inputValue === '';
			return gone || brnComboboxShowsLabel(state, state.inputValue, context) ? 'untouched' : 'changed';
		}
	}
}
