import type { BrnFilterGroupKey } from '@spartan-ng/brain/core/pure';
import { brnAutocompleteHiddenInputOwnsValue } from './brn-autocomplete-hidden-input';
import { brnAutocompleteHighlightOf, brnAutocompleteRenderedOf } from './brn-autocomplete-list';
import type {
	BrnAutocompleteContext,
	BrnAutocompleteEntry,
	BrnAutocompleteInline,
	BrnAutocompleteLive,
	BrnAutocompleteState,
} from './brn-autocomplete-model';

export function brnAutocompleteHighlighted<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
): Key | null {
	const highlight = brnAutocompleteHighlightOf(state);
	return highlight.kind === 'item' ? highlight.key : null;
}

export function brnAutocompleteInputValue<Key, Value, Cause>(state: BrnAutocompleteState<Key, Value, Cause>): string {
	if (state.kind === 'destroyed') return '';
	return state.completion === '' ? state.value : state.completion;
}

export function brnAutocompleteHolds<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause> | BrnAutocompleteInline<Key, Value, Cause>,
	text: string,
): boolean {
	return state.typing !== 'typed' && brnAutocompleteInputValue(state) === text;
}

export function brnAutocompleteVisibleEntries<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): readonly BrnAutocompleteEntry<Key, Value>[] {
	return state.kind === 'destroyed' ? [] : brnAutocompleteRenderedOf(state, context);
}

export function brnAutocompleteHiddenInputOwns<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
): boolean {
	return state.kind !== 'destroyed' && brnAutocompleteHiddenInputOwnsValue(state);
}

export function brnAutocompleteIsInline<Key, Value, Cause>(state: BrnAutocompleteState<Key, Value, Cause>): boolean {
	return state.kind === 'inline';
}

export function brnAutocompleteExpanded<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	popupOpen: boolean,
): boolean {
	return popupOpen || brnAutocompleteIsInline(state);
}

export function brnAutocompleteListEmpty<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): boolean {
	return state.kind !== 'destroyed' && brnAutocompleteVisibleEntries(state, context).length === 0;
}

export function brnAutocompleteGroupHidden<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	group: BrnFilterGroupKey,
	context: BrnAutocompleteContext<Key, Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const members = state.entries.filter((entry) => entry.group === group);
	const visible = brnAutocompleteVisibleEntries(state, context);
	return members.length > 0 && !members.some((entry) => visible.includes(entry));
}
