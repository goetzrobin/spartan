import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightAt, brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import { brnAutocompleteCompletes, brnAutocompleteRenderedOf } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteFocus,
	type BrnAutocompleteInline,
	type BrnAutocompleteStep,
	brnAutocompleteHighlightWith,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { brnAutocompleteReindexFlushed } from './brn-autocomplete-reindex';

type Inline<Key, Value, Cause> = BrnAutocompleteInline<Key, Value, Cause>;
type FocusEvent<Key, Value, Cause> = Extract<
	BrnAutocompleteEvent<Key, Value, Cause>,
	{ readonly type: 'input-focused' | 'input-blurred' | 'input-removed' | 'disabled-changed' }
>;

export function brnAutocompleteFocusAfter<Key, Value, Cause>(
	focus: BrnAutocompleteFocus,
	event: FocusEvent<Key, Value, Cause>,
): BrnAutocompleteFocus {
	switch (event.type) {
		case 'input-focused': {
			return 'inside';
		}
		case 'input-blurred': {
			return event.to === 'window' ? focus : 'outside';
		}
		case 'input-removed': {
			return 'outside';
		}
		case 'disabled-changed': {
			return event.disabled ? 'outside' : focus;
		}
	}
}

function highlightLeft<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (state.highlight.kind === 'none' || context.autoHighlight === 'always') return brnAutocompleteStepped(state);
	return brnAutocompleteStepped<Key, Value, Cause>(
		{
			...state,
			highlight: BRN_LIST_NO_HIGHLIGHT,
			left: state.highlight,
			completion: state.highlight.reason === 'pointer' ? state.completion : '',
			reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
		},
		[
			...brnAutocompleteReindexFlushed<Key, Cause>(state.reindex, state.highlight),
			...brnListHighlightCommands(state.highlight, BRN_LIST_NO_HIGHLIGHT, 'none'),
		],
	);
}

function highlightRestored<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (state.left.kind === 'none') return brnAutocompleteStepped(state);
	const rendered = brnAutocompleteRenderedOf(state, context);
	const at = brnListHighlightAt(rendered, state.left.index, state.left.reason);
	const back = { ...state, left: BRN_LIST_NO_HIGHLIGHT };
	if (at.kind === 'none') return brnAutocompleteStepped(back);
	const completes = brnAutocompleteCompletes(context) && at.reason !== 'pointer';
	return brnAutocompleteStepped<Key, Value, Cause>(
		{
			...back,
			highlight: brnAutocompleteHighlightWith(at, state.left.origin),
			completion: completes ? (rendered[at.index]?.label ?? state.completion) : state.completion,
		},
		brnListHighlightCommands(state.highlight, { ...at, reason: 'none' }, 'none'),
	);
}

export function brnAutocompleteInlineFocused<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: FocusEvent<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	const focus = brnAutocompleteFocusAfter(state.focus, event);
	const moved = state.focus === focus ? state : { ...state, focus };
	switch (event.type) {
		case 'input-focused': {
			return highlightRestored(moved, context);
		}
		case 'input-blurred':
		case 'input-removed': {
			return highlightLeft(moved, context);
		}
		case 'disabled-changed': {
			return event.disabled ? highlightLeft(moved, context) : brnAutocompleteStepped(moved);
		}
	}
}

export function brnAutocompleteInlineArmed<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): Inline<Key, Value, Cause> {
	if (state.focus === 'inside' || context.autoHighlight === 'always' || state.typing === 'idle') return state;
	switch (event.type) {
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'items-ordered':
		case 'matching-changed':
		case 'mode-changed':
		case 'value-changed':
		case 'value-taken': {
			return { ...state, typing: 'idle' };
		}
		case 'read-only-changed':
		case 'value-refused':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'input-registered':
		case 'inline-changed':
		case 'input-focused':
		case 'input-blurred':
		case 'input-removed':
		case 'disabled-changed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'submit-rendered':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'clear-pressed':
		case 'popup-opened':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return state;
		}
	}
}
