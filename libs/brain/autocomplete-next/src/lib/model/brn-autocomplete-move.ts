import {
	brnListHighlightAt,
	brnListHighlightIndex,
	brnListNextIndex,
	brnListPageIndex,
} from '@spartan-ng/brain/core/pure';
import { brnAutocompleteHighlightWith } from './brn-autocomplete-highlight';
import { brnAutocompleteRenderedOf, brnAutocompleteSettled } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_HANDLED,
	type BrnAutocompleteContext,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';

const PAGE = 10;

function movedTo<Key, Value, Cause>(
	state: BrnAutocompleteOpen<Key, Value, Cause>,
	index: number,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	const highlight = brnListHighlightAt(brnAutocompleteRenderedOf(state, context), index, 'keyboard');
	const step = brnAutocompleteSettled<Key, Value, Cause>(
		state,
		{ ...state, highlight: brnAutocompleteHighlightWith(highlight, 'user'), modality: 'keyboard' },
		context,
		{ cause: 'held', opening: 'none', clearedBy: 'keyboard', movedBy: 'user' },
	);
	return { ...step, result: BRN_AUTOCOMPLETE_HANDLED };
}

function arrowIndex<Key, Value, Cause>(
	state: BrnAutocompleteOpen<Key, Value, Cause>,
	key: 'ArrowDown' | 'ArrowUp',
	context: BrnAutocompleteContext<Key, Value>,
): number {
	return brnListNextIndex(
		brnAutocompleteRenderedOf(state, context),
		brnListHighlightIndex(state.highlight),
		key === 'ArrowDown' ? 'next' : 'previous',
		{
			loopFocus: context.loopFocus,
			allowEscape: context.loopFocus && context.autoHighlight === 'off',
			skipDisabled: context.skipDisabledItems,
		},
	);
}

function jumpDistance(key: string, count: number): number | null {
	switch (key) {
		case 'Home': {
			return -count;
		}
		case 'End': {
			return count;
		}
		case 'PageUp': {
			return -PAGE;
		}
		case 'PageDown': {
			return PAGE;
		}
	}
	return null;
}

export function brnAutocompleteJumped<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	key: string,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> | null {
	if (state.kind !== 'open' || !context.jumpKeys) return null;
	const rendered = brnAutocompleteRenderedOf(state, context);
	const distance = jumpDistance(key, rendered.length);
	if (distance === null) return null;
	const current = brnListHighlightIndex(state.highlight);
	return movedTo(state, brnListPageIndex(rendered, current, distance, context.skipDisabledItems), context);
}

export function brnAutocompleteNavigated<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	key: 'ArrowDown' | 'ArrowUp',
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return movedTo(state, arrowIndex(state, key, context), context);
		}
		case 'closed': {
			return brnAutocompleteStepped({ ...state, opening: key === 'ArrowDown' ? 'first' : 'last' }, [], {
				...BRN_AUTOCOMPLETE_HANDLED,
				request: { kind: 'open', reason: 'list-navigation' },
			});
		}
		case 'closing': {
			return brnAutocompleteStepped(state);
		}
	}
}
