import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import { brnAutocompleteHolds } from './brn-autocomplete-derived';
import { brnAutocompleteSettled } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_CONSUMED,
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
import { brnAutocompleteJumped, brnAutocompleteNavigated } from './brn-autocomplete-move';
import { brnAutocompleteEditable, brnAutocompletePicked } from './brn-autocomplete-pick';
import { brnAutocompleteRequeried } from './brn-autocomplete-reindex';
import { BRN_AUTOCOMPLETE_HELD_SETTLE, type BrnAutocompleteSettleCause } from './brn-autocomplete-settle';
import { brnAutocompleteSubmitAfter } from './brn-autocomplete-submit';

type Live<Key, Value, Cause> = BrnAutocompleteLive<Key, Value, Cause>;
type Open<Key, Value, Cause> = BrnAutocompleteOpen<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnAutocompleteStep<Key, Value, Cause>;

function clearCloses<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): boolean {
	return value === '' && !context.openOnInputClick && state.inputPlacement !== 'in-popup';
}

function editRequest<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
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
	state: Live<Key, Value, Cause>,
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

export function brnAutocompleteInputEditedToSame<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	typed: boolean,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnAutocompleteEditable(context)) return brnAutocompleteStepped(state);
	return brnAutocompleteRequesting(
		brnAutocompleteStepped<Key, Value, Cause>({ ...state, typing: 'idle' }),
		editRequest(state, value, typed, context),
	);
}

export function brnAutocompleteComposing<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnAutocompleteEditable(context)) return brnAutocompleteStepped(state);
	const query = context.normalizeQuery(value);
	switch (state.kind) {
		case 'open': {
			const keeps = context.autoHighlight !== 'off' && query !== '';
			const cleared = keeps ? state : { ...state, highlight: BRN_LIST_NO_HIGHLIGHT };
			const step = brnAutocompleteSettled<Key, Value, Cause>(state, cleared, context, BRN_AUTOCOMPLETE_HELD_SETTLE);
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

function valueChangeCause(typed: boolean, requeried: boolean): BrnAutocompleteSettleCause {
	if (typed) return 'typed';
	return requeried ? 'requeried' : 'held';
}

export function brnAutocompleteValueChanged<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	const typed = state.typing === 'typed';
	const typing = typed && context.normalizeQuery(value) !== '' ? 'queried' : 'idle';
	const submitting = brnAutocompleteSubmitAfter<Key, Value, Cause>(state, value);
	const reset: Live<Key, Value, Cause> = {
		...state,
		value,
		completion: '',
		typing,
		submit: submitting.submit,
	};
	const requeried = !typed && context.normalizeQuery(value) !== context.normalizeQuery(state.value);
	const changed = requeried ? brnAutocompleteRequeried(reset) : reset;
	if (state.value === value && state.completion === '') return brnAutocompleteStepped(changed, submitting.commands);
	const scroll: readonly BrnAutocompleteCommand<Key, Cause>[] =
		typed && state.kind === 'open' ? [{ type: 'reset-scroll' }] : [];
	return brnAutocompleteSettled<Key, Value, Cause>(
		state,
		changed,
		context,
		{
			cause: valueChangeCause(typed, requeried),
			opening: 'none',
			clearedBy: 'none',
			movedBy: requeried ? 'list' : 'user',
		},
		[...scroll, ...submitting.commands],
	);
}

export function brnAutocompleteValueTaken<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	const pending = state.typing === 'typed' || state.submit.kind === 'awaiting-value';
	return pending && state.value === value
		? brnAutocompleteValueChanged(state, value, context)
		: brnAutocompleteStepped(state);
}

function openKey<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	key: string,
	cause: Cause,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	const highlighted = state.highlight.kind === 'item' ? state.highlight.key : null;
	switch (key) {
		case 'Enter': {
			if (highlighted === null) {
				return brnAutocompleteRequesting(brnAutocompleteStepped<Key, Value, Cause>(state), {
					kind: 'close',
					reason: 'none',
				});
			}
			return brnAutocompletePicked(state, highlighted, cause, 'key', context);
		}
		case ' ': {
			if (state.value !== '' || state.completion !== '') return brnAutocompleteStepped(state);
			if (highlighted === null) return brnAutocompleteStepped(state, [], BRN_AUTOCOMPLETE_CONSUMED);
			return brnAutocompletePicked(state, highlighted, cause, 'key', context);
		}
	}
	return brnAutocompleteStepped(state);
}

function closedKey<Key, Value, Cause>(
	state: BrnAutocompleteClosed<Key, Value, Cause>,
	key: string,
	cause: Cause,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'Escape': {
			if (brnAutocompleteHolds(state, '')) return brnAutocompleteStepped(state);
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
	state: Live<Key, Value, Cause>,
	key: string,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'ArrowDown':
		case 'ArrowUp': {
			return brnAutocompleteNavigated(state, key, context);
		}
		case 'Enter': {
			const blocks = state.kind === 'open' && state.highlight.kind === 'item';
			return brnAutocompleteStepped(state, [], blocks ? BRN_AUTOCOMPLETE_CONSUMED : BRN_AUTOCOMPLETE_PASSED);
		}
	}
	return brnAutocompleteStepped(state);
}

export function brnAutocompleteKeyPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Extract<BrnAutocompleteEvent<Key, Value, Cause>, { readonly type: 'key-pressed' }>,
	context: BrnAutocompleteContext<Key, Value>,
): Step<Key, Value, Cause> {
	const { press, cause } = event;
	if (press.modifiers.length > 0 || context.disabled) return brnAutocompleteStepped(state);
	const jumped = press.composing ? null : brnAutocompleteJumped<Key, Value, Cause>(state, press.key, context);
	if (jumped !== null) return jumped;
	if (context.readOnly) return press.composing ? brnAutocompleteStepped(state) : browsed(state, press.key, context);
	if (press.key === 'Home' || press.key === 'End') {
		return brnAutocompleteStepped(
			state,
			[{ type: 'move-caret', to: press.key === 'Home' ? 'start' : 'end' }],
			BRN_AUTOCOMPLETE_CONSUMED,
		);
	}
	if (press.composing) return brnAutocompleteStepped(state);
	if (press.key === 'ArrowDown' || press.key === 'ArrowUp') return brnAutocompleteNavigated(state, press.key, context);
	switch (state.kind) {
		case 'open': {
			return openKey(state, press.key, cause, context);
		}
		case 'closed': {
			return closedKey(state, press.key, cause);
		}
		case 'closing': {
			return brnAutocompleteStepped(state);
		}
	}
}
