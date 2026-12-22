import { brnComboboxInputModeAfter } from './brn-combobox-input-mode';
import type {
	BrnComboboxClosingText,
	BrnComboboxContext,
	BrnComboboxLive,
	BrnComboboxOpen,
	BrnComboboxQueryEdit,
} from './brn-combobox-model';
import { brnComboboxLabelOf, brnComboboxShowsLabel } from './brn-combobox-query';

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

function leftBefore(text: BrnComboboxClosingText): string | null {
	switch (text.kind) {
		case 'untouched': {
			return null;
		}
		case 'left': {
			return text.text;
		}
		case 'typed': {
			return text.left;
		}
	}
}

export function brnComboboxTyping<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	typed: string,
): Live<Key, Value, Cause> {
	if (state.kind !== 'closing') return state;
	return { ...state, text: { kind: 'typed', text: typed, left: leftBefore(state.text) } };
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
	const left = leftBefore(state.text);
	if (left === null || state.inputPlacement !== 'in-popup' || state.inputValue === '') return false;
	if (state.text.kind === 'typed' && state.inputValue === state.text.text) return false;
	return (
		context.normalizeQuery(state.inputValue) === left || state.inputValue === brnComboboxLabelOf(state.value, context)
	);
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
		case 'typed': {
			return 'changed';
		}
		case 'left': {
			return writesQuery(state, inputValue, context) ? 'changed' : 'untouched';
		}
	}
}
