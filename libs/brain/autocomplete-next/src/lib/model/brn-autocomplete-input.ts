import type { BrnListHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListHighlightAt,
	brnListHighlightIndex,
	brnListNextIndex,
} from '@spartan-ng/brain/core/pure';
import {
	BRN_AUTOCOMPLETE_LIST_SETTLE,
	brnAutocompleteRenderedOf,
	brnAutocompleteSettled,
} from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_CONSUMED,
	BRN_AUTOCOMPLETE_HANDLED,
	BRN_AUTOCOMPLETE_NO_REQUEST,
	BRN_AUTOCOMPLETE_PASSED,
	BRN_AUTOCOMPLETE_STOPPED,
	type BrnAutocompleteClosed,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteRequest,
	type BrnAutocompleteStep,
	brnAutocompleteRequesting,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';

type Live<Key, Value> = BrnAutocompleteLive<Key, Value>;
type Open<Key, Value> = BrnAutocompleteOpen<Key, Value>;
type Step<Key, Value, Cause> = BrnAutocompleteStep<Key, Value, Cause>;

export function brnAutocompleteEditable<Key, Value>(context: BrnAutocompleteContext<Key, Value>): boolean {
	return !context.disabled && !context.readOnly;
}

function clearCloses<Key, Value>(
	state: Live<Key, Value>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): boolean {
	return value === '' && !context.openOnInputClick && state.inputPlacement !== 'in-popup';
}

function editRequest<Key, Value>(
	state: Live<Key, Value>,
	value: string,
	typed: boolean,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteRequest {
	if (state.kind === 'open' && clearCloses(state, value, context)) return { kind: 'close', reason: 'input-clear' };
	if (typed && state.kind !== 'open' && context.normalizeQuery(value) !== '') {
		return { kind: 'open', reason: 'input-change' };
	}
	return BRN_AUTOCOMPLETE_NO_REQUEST;
}

export function brnAutocompleteInputEdited<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: string,
	typed: boolean,
	cause: Cause,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnAutocompleteEditable(context)) return brnAutocompleteStepped(state);
	const step = brnAutocompleteStepped<Key, Value, Cause>({ ...state, typing: typed ? 'typed' : 'idle' }, [
		{ type: 'propose-value', value, reason: 'input-change', cause },
	]);
	return brnAutocompleteRequesting(step, editRequest(state, value, typed, context));
}

export function brnAutocompleteComposing<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnAutocompleteEditable(context)) return brnAutocompleteStepped(state);
	const query = context.normalizeQuery(value);
	switch (state.kind) {
		case 'open': {
			const keeps = context.autoHighlight !== 'off' && query !== '';
			const cleared = keeps ? state : { ...state, highlight: BRN_LIST_NO_HIGHLIGHT };
			const step = brnAutocompleteSettled<Key, Value, Cause>(state, cleared, context, BRN_AUTOCOMPLETE_LIST_SETTLE);
			return brnAutocompleteRequesting(
				step,
				clearCloses(state, value, context) ? { kind: 'close', reason: 'input-clear' } : BRN_AUTOCOMPLETE_NO_REQUEST,
			);
		}
		case 'closed':
		case 'closing': {
			if (query === '') return brnAutocompleteStepped(state);
			return brnAutocompleteRequesting(brnAutocompleteStepped<Key, Value, Cause>(state), {
				kind: 'open',
				reason: 'input-change',
			});
		}
	}
}

export function brnAutocompleteValueChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	const typed = state.typing === 'typed';
	const typing = typed && context.normalizeQuery(value) !== '' ? 'queried' : 'idle';
	const submit: readonly BrnAutocompleteCommand<Key, Cause>[] =
		state.submit === 'awaiting-value' ? [{ type: 'request-submit', value }] : [];
	const changed: Live<Key, Value> = { ...state, value, completion: '', typing, submit: 'idle' };
	if (state.value === value && state.completion === '') return brnAutocompleteStepped(changed, submit);
	const scroll: readonly BrnAutocompleteCommand<Key, Cause>[] =
		typed && state.kind === 'open' ? [{ type: 'reset-scroll' }] : [];
	return brnAutocompleteSettled<Key, Value, Cause>(
		state,
		changed,
		context,
		{ cause: typed ? 'typed' : 'list', opening: 'none', clearedBy: 'none' },
		[...scroll, ...submit],
	);
}

function moved<Key, Value>(
	state: Open<Key, Value>,
	key: 'ArrowDown' | 'ArrowUp',
	context: BrnAutocompleteContext<Key, Value>,
): BrnListHighlight<Key> {
	const rendered = brnAutocompleteRenderedOf(state, context);
	const index = brnListNextIndex(
		rendered,
		brnListHighlightIndex(state.highlight),
		key === 'ArrowDown' ? 'next' : 'previous',
		{
			loopFocus: context.loopFocus,
			allowEscape: context.loopFocus && context.autoHighlight === 'off',
			skipDisabled: false,
		},
	);
	return brnListHighlightAt(rendered, index, 'keyboard');
}

function picks<Key, Value>(state: Open<Key, Value>, key: Key): BrnAutocompleteRequest {
	const entry = state.entries.find((candidate) => candidate.key === key);
	return entry === undefined || entry.disabled ? BRN_AUTOCOMPLETE_NO_REQUEST : { kind: 'close', reason: 'item-press' };
}

function openKey<Key, Value, Cause>(state: Open<Key, Value>, key: string): Step<Key, Value, Cause> {
	const highlighted = state.highlight.kind === 'item' ? state.highlight.key : null;
	switch (key) {
		case 'Enter': {
			if (highlighted === null) {
				return brnAutocompleteRequesting(brnAutocompleteStepped<Key, Value, Cause>(state), {
					kind: 'close',
					reason: 'none',
				});
			}
			return brnAutocompleteStepped(state, [{ type: 'click-item', key: highlighted }], {
				...BRN_AUTOCOMPLETE_CONSUMED,
				request: picks(state, highlighted),
			});
		}
		case ' ': {
			if (state.value !== '' || state.completion !== '') return brnAutocompleteStepped(state);
			if (highlighted === null) return brnAutocompleteStepped(state, [], BRN_AUTOCOMPLETE_CONSUMED);
			return brnAutocompleteStepped(state, [{ type: 'click-item', key: highlighted }], {
				...BRN_AUTOCOMPLETE_CONSUMED,
				request: picks(state, highlighted),
			});
		}
	}
	return brnAutocompleteStepped(state);
}

function closedKey<Key, Value, Cause>(
	state: BrnAutocompleteClosed<Key, Value>,
	key: string,
	cause: Cause,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'Escape': {
			if (state.value === '') return brnAutocompleteStepped(state);
			return brnAutocompleteStepped(
				state,
				[{ type: 'propose-value', value: '', reason: 'escape-key', cause }],
				BRN_AUTOCOMPLETE_STOPPED,
			);
		}
	}
	return brnAutocompleteStepped(state);
}

function browsed<Key, Value, Cause>(
	state: Live<Key, Value>,
	key: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'ArrowDown':
		case 'ArrowUp': {
			return navigated(state, key, context);
		}
		case 'Enter': {
			const blocks = state.kind === 'open' && state.highlight.kind === 'item';
			return brnAutocompleteStepped(state, [], blocks ? BRN_AUTOCOMPLETE_CONSUMED : BRN_AUTOCOMPLETE_PASSED);
		}
	}
	return brnAutocompleteStepped(state);
}

function navigated<Key, Value, Cause>(
	state: Live<Key, Value>,
	key: 'ArrowDown' | 'ArrowUp',
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			const step = brnAutocompleteSettled<Key, Value, Cause>(
				state,
				{ ...state, highlight: moved(state, key, context), modality: 'keyboard' },
				context,
				{ cause: 'list', opening: 'none', clearedBy: 'keyboard' },
			);
			return { ...step, result: BRN_AUTOCOMPLETE_HANDLED };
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

export function brnAutocompleteKeyPressed<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: Extract<BrnAutocompleteEvent<Key, Value, Cause>, { readonly type: 'key-pressed' }>,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	const { press, cause } = event;
	if (press.modifiers.length > 0 || context.disabled) return brnAutocompleteStepped(state);
	if (context.readOnly) return press.composing ? brnAutocompleteStepped(state) : browsed(state, press.key, context);
	if (press.key === 'Home' || press.key === 'End') {
		return brnAutocompleteStepped(
			state,
			[{ type: 'move-caret', to: press.key === 'Home' ? 'start' : 'end' }],
			BRN_AUTOCOMPLETE_CONSUMED,
		);
	}
	if (press.composing) return brnAutocompleteStepped(state);
	if (press.key === 'ArrowDown' || press.key === 'ArrowUp') return navigated(state, press.key, context);
	switch (state.kind) {
		case 'open': {
			return openKey<Key, Value, Cause>(state, press.key);
		}
		case 'closed': {
			return closedKey(state, press.key, cause);
		}
		case 'closing': {
			return brnAutocompleteStepped(state);
		}
	}
}
