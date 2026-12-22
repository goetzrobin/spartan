import { brnComboboxInputModeAfter } from './brn-combobox-input-mode';
import type {
	BrnComboboxClosingText,
	BrnComboboxContext,
	BrnComboboxLive,
	BrnComboboxOpen,
	BrnComboboxQueryEdit,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxLabelOf, brnComboboxShowsLabel } from './brn-combobox-query';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Closing<Key, Value, Cause> = Extract<Live<Key, Value, Cause>, { readonly kind: 'closing' }>;

function writesQuery<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	if (context.normalizeQuery(text) === '') return false;
	return state.inputPlacement === 'in-popup' || !brnComboboxShowsLabel(state.value, text, context);
}

function askedFrom(text: BrnComboboxClosingText, by: 'edit' | 'composition'): BrnComboboxClosingText {
	switch (text.kind) {
		case 'left': {
			return { kind: 'asking', left: text };
		}
		case 'asking': {
			return text;
		}
		case 'untouched':
		case 'released': {
			return by === 'edit' ? { kind: 'released', query: 'changed' } : text;
		}
	}
}

export function brnComboboxTextAsking<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	by: 'edit' | 'composition',
): Live<Key, Value, Cause> {
	return state.kind === 'closing' ? { ...state, text: askedFrom(state.text, by) } : state;
}

export function brnComboboxTextAnswered<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	answer: 'open-granted' | 'open-refused',
): Live<Key, Value, Cause> {
	if (state.kind !== 'closing' || state.text.kind !== 'asking') return state;
	return { ...state, text: answer === 'open-granted' ? { kind: 'released', query: 'changed' } : state.text.left };
}

export function brnComboboxQueryAfter<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxQueryEdit {
	return writesQuery(state, text, context) ? 'changed' : state.query;
}

export function brnComboboxInputHeld<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Pick<Live<Key, Value, Cause>, 'inputValue' | 'inputMode'> {
	const kept = { inputValue: state.inputValue, inputMode: state.inputMode };
	switch (context.inputValue.kind) {
		case 'own': {
			return kept;
		}
		case 'given': {
			const { value } = context.inputValue;
			if (value === state.inputValue) return kept;
			return { inputValue: value, inputMode: brnComboboxInputModeAfter(state, value, 'none', false, context) };
		}
	}
}

export function brnComboboxTextLeft<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxClosingText {
	const query = brnComboboxFilterQuery(state, context);
	switch (state.query) {
		case 'untouched': {
			return { kind: 'untouched', query };
		}
		case 'changed': {
			return { kind: 'left', query, text: context.normalizeQuery(state.inputValue) };
		}
	}
}

export function brnComboboxLeftover<Key, Value, Cause>(
	state: Closing<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	switch (state.text.kind) {
		case 'untouched':
		case 'asking':
		case 'released': {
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
	return inputValue !== state.inputValue && writesQuery(state, inputValue, context) ? 'changed' : 'untouched';
}

export function brnComboboxReopenedQuery<Key, Value, Cause>(
	state: Closing<Key, Value, Cause>,
	inputValue: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxQueryEdit {
	switch (state.text.kind) {
		case 'untouched': {
			return brnComboboxOpenedQuery(state, inputValue, context);
		}
		case 'asking': {
			return 'changed';
		}
		case 'released': {
			return state.text.query;
		}
		case 'left': {
			return writesQuery(state, inputValue, context) ? 'changed' : 'untouched';
		}
	}
}
