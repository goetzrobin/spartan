import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightAt, brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import type { BrnAutocompleteFocus, BrnAutocompleteInlineFocus } from './brn-autocomplete-focus-state';
import { brnAutocompleteHighlightWith } from './brn-autocomplete-highlight';
import { brnAutocompleteCompletes, brnAutocompleteRenderedOf } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteHighlight,
	type BrnAutocompleteInline,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { brnAutocompleteReindexFlushed, brnAutocompleteReindexOwed } from './brn-autocomplete-reindex';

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

export function brnAutocompleteFocusOf<Key>(focus: BrnAutocompleteInlineFocus<Key>): BrnAutocompleteFocus {
	switch (focus.kind) {
		case 'inside':
		case 'window-away': {
			return 'inside';
		}
		case 'outside': {
			return 'outside';
		}
	}
}

export function brnAutocompleteInlineFocusFrom<Key>(focus: BrnAutocompleteFocus): BrnAutocompleteInlineFocus<Key> {
	return focus === 'inside' ? { kind: 'inside' } : { kind: 'outside', left: BRN_LIST_NO_HIGHLIGHT };
}

function leftOf<Key>(focus: BrnAutocompleteInlineFocus<Key>): BrnAutocompleteHighlight<Key> {
	switch (focus.kind) {
		case 'inside': {
			return BRN_LIST_NO_HIGHLIGHT;
		}
		case 'window-away':
		case 'outside': {
			return focus.left;
		}
	}
}

function away<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	kind: 'window-away' | 'outside',
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	const highlight = state.highlight;
	if (highlight.kind === 'none' || context.autoHighlight === 'always') {
		return brnAutocompleteStepped(
			state.focus.kind === kind ? state : { ...state, focus: { kind, left: leftOf(state.focus) } },
		);
	}
	return brnAutocompleteStepped<Key, Value, Cause>(
		{
			...state,
			focus: { kind, left: highlight },
			highlight: BRN_LIST_NO_HIGHLIGHT,
			completion: highlight.reason === 'pointer' ? state.completion : '',
			reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
		},
		[
			...brnAutocompleteReindexFlushed<Key, Cause>(state.reindex, highlight),
			...brnListHighlightCommands(highlight, BRN_LIST_NO_HIGHLIGHT, 'none'),
		],
	);
}

function returned<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (state.focus.kind === 'inside') return brnAutocompleteStepped(state);
	const left = state.focus.left;
	const back: Inline<Key, Value, Cause> = { ...state, focus: { kind: 'inside' } };
	if (left.kind === 'none') return brnAutocompleteStepped(back);
	const rendered = brnAutocompleteRenderedOf(state, context);
	const at = brnListHighlightAt(rendered, left.index, left.reason);
	if (at.kind === 'none') return brnAutocompleteStepped(back);
	const completes = brnAutocompleteCompletes(context) && at.reason !== 'pointer';
	return brnAutocompleteStepped<Key, Value, Cause>(
		{
			...back,
			highlight: brnAutocompleteHighlightWith(at, left.origin),
			completion: completes ? (rendered[at.index]?.label ?? state.completion) : state.completion,
			reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
		},
		brnListHighlightCommands(
			brnAutocompleteReindexOwed(state.reindex, state.highlight),
			{ ...at, reason: 'none' },
			'none',
		),
	);
}

export function brnAutocompleteInlineFocused<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: FocusEvent<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (event.type) {
		case 'input-focused': {
			return returned(state, context);
		}
		case 'input-blurred': {
			return away(state, event.to === 'window' ? 'window-away' : 'outside', context);
		}
		case 'input-removed': {
			return away(state, 'outside', context);
		}
		case 'disabled-changed': {
			return event.disabled ? away(state, 'outside', context) : brnAutocompleteStepped(state);
		}
	}
}

export function brnAutocompleteInlineArmed<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): Inline<Key, Value, Cause> {
	if (state.focus.kind !== 'outside' || context.autoHighlight === 'always' || state.typing === 'idle') return state;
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
		case 'input-area-pressed':
		case 'trigger-pressed':
		case 'popup-focused':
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
