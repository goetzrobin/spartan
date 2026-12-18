import type {
	BrnSelectContext,
	BrnSelectEntry,
	BrnSelectScrollDirection,
	BrnSelectState,
	BrnSelectValue,
} from './brn-select-model';
import { brnSelectHasValue, brnSelectIsSelected } from './brn-select-selection';

export function brnSelectIsOpen<Key, Value>(state: BrnSelectState<Key, Value>): boolean {
	return state.kind === 'open';
}

export function brnSelectEntries<Key, Value>(state: BrnSelectState<Key, Value>): readonly BrnSelectEntry<Key, Value>[] {
	return state.kind === 'destroyed' ? [] : state.entries;
}

export function brnSelectCurrentValue<Key, Value>(state: BrnSelectState<Key, Value>): BrnSelectValue<Value> | null {
	return state.kind === 'destroyed' ? null : state.value;
}

export function brnSelectSelectedIndex<Key, Value>(state: BrnSelectState<Key, Value>): number {
	if (state.kind === 'destroyed' || state.anchor === null) return -1;
	return state.entries.findIndex((entry) => entry.key === state.anchor);
}

export function brnSelectItemSelected<Key, Value>(
	state: BrnSelectState<Key, Value>,
	key: Key,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const entry = state.entries.find((candidate) => candidate.key === key);
	return entry !== undefined && brnSelectIsSelected(state.value, entry.value, context);
}

export function brnSelectShowsPlaceholder<Key, Value>(
	state: BrnSelectState<Key, Value>,
	context: BrnSelectContext<Value>,
): boolean {
	return state.kind === 'destroyed' || !brnSelectHasValue(state.value, context);
}

export function brnSelectItemsMounted<Key, Value>(state: BrnSelectState<Key, Value>): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'open':
		case 'closing': {
			return true;
		}
		case 'closed': {
			return state.itemsWanted;
		}
	}
}

export function brnSelectArrowVisible<Key, Value>(
	state: BrnSelectState<Key, Value>,
	direction: BrnSelectScrollDirection,
): boolean {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return false;
		}
		case 'open':
		case 'closing': {
			return state.method !== 'touch' && state.arrows[direction];
		}
	}
}

export function brnSelectAlignsItemWithTrigger<Key, Value>(state: BrnSelectState<Key, Value>): boolean {
	return state.kind === 'open' && state.alignment === 'item';
}

export function brnSelectRequiresHiddenValue<Key, Value>(
	state: BrnSelectState<Key, Value>,
	required: boolean,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	return required && !(state.value.kind === 'multiple' && brnSelectHasValue(state.value, context));
}
