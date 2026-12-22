import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import { brnAutocompleteHolds } from './brn-autocomplete-derived';
import { brnAutocompleteFocusAfter } from './brn-autocomplete-focus';
import {
	brnAutocompleteHiddenInputAutofilled,
	brnAutocompleteHiddenInputFocused,
} from './brn-autocomplete-hidden-input';
import { brnAutocompleteInlineNext } from './brn-autocomplete-inline';
import { brnAutocompleteInlineEntered } from './brn-autocomplete-inline-switch';
import {
	brnAutocompleteComposing,
	brnAutocompleteInputEdited,
	brnAutocompleteInputEditedToSame,
	brnAutocompleteKeyPressed,
	brnAutocompleteValueChanged,
	brnAutocompleteValueTaken,
} from './brn-autocomplete-input';
import { brnAutocompleteCompletes, brnAutocompleteHighlightOf, brnAutocompleteListed } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_CONSUMED,
	BRN_AUTOCOMPLETE_NOT_CLICKING,
	BRN_AUTOCOMPLETE_NO_SUBMIT,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteState,
	type BrnAutocompleteStep,
	brnAutocompleteRequesting,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { brnAutocompleteOpeningAnswered } from './brn-autocomplete-opening';
import {
	brnAutocompleteDisarmed,
	brnAutocompleteEditable,
	brnAutocompletePickEnded,
	brnAutocompletePicked,
} from './brn-autocomplete-pick';
import { brnAutocompleteHovered, brnAutocompleteLeft, brnAutocompletePointed } from './brn-autocomplete-pointer';
import {
	brnAutocompletePopupClosed,
	brnAutocompletePopupHidden,
	brnAutocompletePopupOpened,
} from './brn-autocomplete-popup';
import { brnAutocompleteSubmitRendered } from './brn-autocomplete-submit';

type Live<Key, Value, Cause> = BrnAutocompleteLive<Key, Value, Cause>;
type Open<Key, Value, Cause> = BrnAutocompleteOpen<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnAutocompleteStep<Key, Value, Cause>;
type Context<Key, Value> = BrnAutocompleteContext<Key, Value>;
type Of<Key, Value, Cause, Type> = Extract<BrnAutocompleteEvent<Key, Value, Cause>, { readonly type: Type }>;

export function brnInitialAutocompleteState<Key, Value, Cause>(value: string): BrnAutocompleteState<Key, Value, Cause> {
	return {
		kind: 'closed',
		entries: [],
		value,
		completion: '',
		typing: 'idle',
		submit: BRN_AUTOCOMPLETE_NO_SUBMIT,
		inputPlacement: 'in-popup',
		focus: 'outside',
		opening: 'none',
	};
}

function whenOpen<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	step: (open: Open<Key, Value, Cause>) => Step<Key, Value, Cause>,
): Step<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return step(state);
		}
		case 'closed':
		case 'closing': {
			return brnAutocompleteStepped(state);
		}
	}
}

function inputPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	if (context.disabled) return brnAutocompleteStepped(state);
	switch (state.kind) {
		case 'open': {
			return brnAutocompleteStepped({ ...state, modality: 'pointer' });
		}
		case 'closed':
		case 'closing': {
			if (!context.openOnInputClick) return brnAutocompleteStepped(state);
			return brnAutocompleteRequesting(brnAutocompleteStepped<Key, Value, Cause>(state), {
				kind: 'open',
				reason: 'input-press',
			});
		}
	}
}

function itemPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'item-pressed'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	if (state.kind === 'open' && state.pick.kind === 'clicking' && state.pick.key === event.key) {
		return brnAutocompleteRequesting(brnAutocompleteStepped({ ...state, pick: BRN_AUTOCOMPLETE_NOT_CLICKING }), {
			kind: 'item-press-close',
			cause: state.pick.cause,
		});
	}
	switch (state.kind) {
		case 'open': {
			return brnAutocompletePicked(state, event.key, event.cause, 'press', context);
		}
		case 'closed':
		case 'closing': {
			return brnAutocompleteStepped(state, [], BRN_AUTOCOMPLETE_CONSUMED);
		}
	}
}

function linkPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'item-link-pressed'>,
): Step<Key, Value, Cause> {
	if (state.kind !== 'open') return brnAutocompleteStepped(state);
	const { pick } = state;
	const cause = pick.kind === 'clicking' && pick.key === event.key ? pick.cause : event.cause;
	const ended = brnAutocompleteStepped<Key, Value, Cause>({ ...state, pick: BRN_AUTOCOMPLETE_NOT_CLICKING });
	return event.target === 'page' ? ended : brnAutocompleteRequesting(ended, { kind: 'item-press-close', cause });
}

function clearPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'clear-pressed'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnAutocompleteEditable(context)) return brnAutocompleteStepped(state);
	const clear: readonly BrnAutocompleteCommand<Key, Cause>[] = brnAutocompleteHolds(state, '')
		? []
		: [{ type: 'propose-value', value: '', reason: 'clear-press', cause: event.cause }];
	const cleared: Live<Key, Value, Cause> =
		state.kind === 'open' ? { ...state, highlight: BRN_LIST_NO_HIGHLIGHT, completion: '' } : state;
	return brnAutocompleteStepped<Key, Value, Cause>({ ...cleared, typing: 'idle' }, [
		...brnListHighlightCommands(brnAutocompleteHighlightOf(state), brnAutocompleteHighlightOf(cleared), 'none'),
		...clear,
		{ type: 'focus-input' },
	]);
}

function live<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	switch (event.type) {
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'items-ordered':
		case 'matching-changed': {
			return brnAutocompleteListed(state, event, context);
		}
		case 'mode-changed': {
			const kept = brnAutocompleteCompletes(context) ? state : { ...state, completion: '' };
			return brnAutocompleteListed(kept, { type: 'matching-changed' }, context);
		}
		case 'read-only-changed': {
			return brnAutocompleteStepped(brnAutocompleteCompletes(context) ? state : { ...state, completion: '' });
		}
		case 'value-changed': {
			return brnAutocompleteValueChanged(state, event.value, context);
		}
		case 'value-taken': {
			return brnAutocompleteValueTaken(state, event.value, context);
		}
		case 'value-refused': {
			return brnAutocompleteStepped({
				...state,
				typing: state.typing === 'typed' ? 'idle' : state.typing,
				submit: BRN_AUTOCOMPLETE_NO_SUBMIT,
			});
		}
		case 'input-edited': {
			if (event.composing) return brnAutocompleteComposing<Key, Value, Cause>(state, event.value, context);
			if (brnAutocompleteHolds(state, event.value)) {
				return brnAutocompleteInputEditedToSame(state, event.value, event.typed, context);
			}
			return brnAutocompleteInputEdited(state, event.value, event.typed, event.cause, context);
		}
		case 'composition-ended': {
			return brnAutocompleteInputEdited(state, event.value, true, event.cause, context);
		}
		case 'key-pressed': {
			return brnAutocompleteKeyPressed(state, event, context);
		}
		case 'input-registered': {
			return brnAutocompleteStepped({ ...state, inputPlacement: event.placement });
		}
		case 'input-pressed': {
			return inputPressed<Key, Value, Cause>(state, context);
		}
		case 'trigger-pressed': {
			if (context.disabled || context.readOnly) return brnAutocompleteStepped(state);
			return brnAutocompleteStepped(state, [{ type: 'focus-input' }]);
		}
		case 'item-hovered': {
			return brnAutocompletePointed(
				whenOpen(state, (open) => brnAutocompleteHovered(open, event, context)),
				event.cause,
			);
		}
		case 'items-left': {
			return brnAutocompletePointed(
				whenOpen(state, (open) => brnAutocompleteLeft(open, event, context)),
				event.cause,
			);
		}
		case 'item-pressed': {
			return itemPressed(state, event, context);
		}
		case 'item-link-pressed': {
			return linkPressed(state, event);
		}
		case 'list-enter-pressed': {
			if (state.kind !== 'open' || state.highlight.kind !== 'item') return brnAutocompleteStepped(state);
			return brnAutocompletePicked(state, state.highlight.key, event.cause, 'key', context);
		}
		case 'clear-pressed': {
			return clearPressed(state, event, context);
		}
		case 'popup-opened': {
			return brnAutocompletePopupOpened(state, event.modality, context);
		}
		case 'popup-closed': {
			return brnAutocompletePopupClosed(state);
		}
		case 'popup-hidden': {
			return brnAutocompletePopupHidden(state);
		}
		case 'inline-changed': {
			return brnAutocompleteInlineEntered(state, event.inline);
		}
		case 'hidden-input-autofilled': {
			return brnAutocompleteHiddenInputAutofilled(state, event.value, event.cause, context);
		}
		case 'hidden-input-focused': {
			return brnAutocompleteHiddenInputFocused(state);
		}
		case 'submit-rendered': {
			return brnAutocompleteSubmitRendered(state);
		}
		case 'input-focused':
		case 'input-blurred':
		case 'input-removed':
		case 'disabled-changed': {
			const focus = brnAutocompleteFocusAfter(state.focus, event);
			return brnAutocompleteStepped(state.focus === focus ? state : { ...state, focus });
		}
		case 'destroyed': {
			return brnAutocompleteStepped({ kind: 'destroyed' });
		}
	}
}

export function nextBrnAutocompleteState<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return brnAutocompleteStepped(state);
		}
		case 'closed':
		case 'open':
		case 'closing': {
			return livePath(state, event, context);
		}
		case 'inline': {
			return brnAutocompleteInlineNext(state, event, context, livePath);
		}
	}
}

function livePath<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	return live(
		brnAutocompletePickEnded(brnAutocompleteDisarmed(brnAutocompleteOpeningAnswered(state, event), event), event),
		event,
		context,
	);
}
