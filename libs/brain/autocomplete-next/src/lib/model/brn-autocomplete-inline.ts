import { brnAutocompleteHolds } from './brn-autocomplete-derived';
import {
	brnAutocompleteFocusOf,
	brnAutocompleteInlineArmed,
	brnAutocompleteInlineFocused,
} from './brn-autocomplete-focus';
import {
	brnAutocompleteHiddenInputAutofilled,
	brnAutocompleteHiddenInputFocused,
} from './brn-autocomplete-hidden-input';
import { BRN_AUTOCOMPLETE_INLINE_POPUP_CLOSED, brnAutocompleteInlineLeft } from './brn-autocomplete-inline-switch';
import {
	BRN_AUTOCOMPLETE_OPENING_SETTLED,
	brnAutocompleteBaseOf,
	brnAutocompleteStepped,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteInline,
	type BrnAutocompleteOpen,
	type BrnAutocompletePressRequest,
	type BrnAutocompleteResult,
	type BrnAutocompleteState,
	type BrnAutocompleteStep,
} from './brn-autocomplete-model';

type Inline<Key, Value, Cause> = BrnAutocompleteInline<Key, Value, Cause>;
type Open<Key, Value, Cause> = BrnAutocompleteOpen<Key, Value, Cause>;
type Event<Key, Value, Cause> = BrnAutocompleteEvent<Key, Value, Cause>;
type Context<Key, Value> = BrnAutocompleteContext<Key, Value>;

export type BrnAutocompleteInlineRequest<Key> =
	{ readonly kind: 'none' } | { readonly kind: 'press-highlighted'; readonly key: Key };

export interface BrnAutocompleteInlineStep<Key, Value, Cause> {
	readonly state: BrnAutocompleteState<Key, Value, Cause>;
	readonly commands: readonly BrnAutocompleteCommand<Key, Cause>[];
	readonly result: Omit<BrnAutocompleteResult, 'request'> & {
		readonly request: BrnAutocompleteInlineRequest<Key>;
	};
}

export type BrnAutocompleteOpenPath<Key, Value, Cause> = (
	state: Open<Key, Value, Cause>,
	event: Event<Key, Value, Cause>,
	context: Context<Key, Value>,
) => BrnAutocompleteStep<Key, Value, Cause>;

const NO_REQUEST: { readonly kind: 'none' } = { kind: 'none' };

function inlineStepped<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	commands: readonly BrnAutocompleteCommand<Key, Cause>[] = [],
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	const { result } = brnAutocompleteStepped(state, commands);
	return { state, commands, result: { ...result, request: NO_REQUEST } };
}

function asOpen<Key, Value, Cause>(state: Inline<Key, Value, Cause>): Open<Key, Value, Cause> {
	return {
		kind: 'open',
		...brnAutocompleteBaseOf(state),
		inputPlacement: 'beside-trigger',
		focus: brnAutocompleteFocusOf(state.focus),
		highlight: state.highlight,
		modality: state.modality,
		pick: state.pick,
		reindex: state.reindex,
		opening: BRN_AUTOCOMPLETE_OPENING_SETTLED,
	};
}

function inlineRequest<Key, Cause>(
	request: BrnAutocompletePressRequest<Key, Cause>,
): BrnAutocompleteInlineRequest<Key> {
	switch (request.kind) {
		case 'none':
		case 'open':
		case 'close':
		case 'item-press-close': {
			return NO_REQUEST;
		}
		case 'press-highlighted': {
			return request;
		}
	}
}

function backInline<Key, Value, Cause>(
	before: Inline<Key, Value, Cause>,
	step: BrnAutocompleteStep<Key, Value, Cause>,
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	const result = { ...step.result, request: inlineRequest(step.result.request) };
	switch (step.state.kind) {
		case 'open': {
			const open = step.state;
			const state: Inline<Key, Value, Cause> = {
				kind: 'inline',
				popup: before.popup,
				...brnAutocompleteBaseOf(open),
				inputPlacement: before.inputPlacement,
				highlight: open.highlight,
				focus: before.focus,
				modality: open.modality,
				pick: open.pick,
				reindex: open.reindex,
			};
			return { state, commands: step.commands, result };
		}
		case 'closed':
		case 'closing':
		case 'inline':
		case 'destroyed': {
			return { state: before, commands: [], result: { ...result, request: NO_REQUEST } };
		}
	}
}

function delegated<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: Event<Key, Value, Cause>,
	context: Context<Key, Value>,
	open: BrnAutocompleteOpenPath<Key, Value, Cause>,
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	const armed = brnAutocompleteInlineArmed(state, event, context);
	return backInline(armed, open(asOpen(armed), event, context));
}

function keyPressed<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: Extract<Event<Key, Value, Cause>, { readonly type: 'key-pressed' }>,
	context: Context<Key, Value>,
	path: BrnAutocompleteOpenPath<Key, Value, Cause>,
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	const step = delegated(state, event, context, path);
	const escapes = event.press.key === 'Escape' && event.press.modifiers.length === 0 && !event.press.composing;
	if (!escapes || context.disabled || context.readOnly || brnAutocompleteHolds(state, '')) return step;
	const clear: BrnAutocompleteCommand<Key, Cause> = {
		type: 'propose-value',
		value: '',
		reason: 'escape-key',
		cause: event.cause,
	};
	const cleared = step.state.kind === 'inline' ? { ...step.state, completion: '' } : step.state;
	return { ...step, state: cleared, commands: [...step.commands, clear] };
}

export function brnAutocompleteInlineNext<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: Event<Key, Value, Cause>,
	context: Context<Key, Value>,
	open: BrnAutocompleteOpenPath<Key, Value, Cause>,
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	switch (event.type) {
		case 'inline-changed': {
			if (event.inline) return inlineStepped(state);
			const left = brnAutocompleteInlineLeft(state, context);
			return inlineStepped(left.state, left.commands);
		}
		case 'hidden-input-autofilled': {
			const step = brnAutocompleteHiddenInputAutofilled(state, event.value, event.cause, context);
			return inlineStepped(step.state, step.commands);
		}
		case 'hidden-input-focused': {
			const step = brnAutocompleteHiddenInputFocused(state);
			return inlineStepped(step.state, step.commands);
		}
		case 'input-focused':
		case 'input-blurred':
		case 'input-removed':
		case 'disabled-changed': {
			const step = brnAutocompleteInlineFocused(state, event, context);
			return inlineStepped(step.state, step.commands);
		}
		case 'input-registered': {
			return inlineStepped({ ...state, inputPlacement: event.placement });
		}
		case 'key-pressed': {
			return keyPressed(state, event, context, open);
		}
		case 'popup-opened': {
			return inlineStepped({ ...state, popup: { kind: 'open', modality: event.modality } });
		}
		case 'popup-closed':
		case 'popup-hidden': {
			return inlineStepped(
				state.popup.kind === 'closed' ? state : { ...state, popup: BRN_AUTOCOMPLETE_INLINE_POPUP_CLOSED },
			);
		}
		case 'destroyed': {
			return inlineStepped({ kind: 'destroyed' });
		}
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'items-ordered':
		case 'matching-changed':
		case 'mode-changed':
		case 'read-only-changed':
		case 'value-changed':
		case 'value-taken':
		case 'value-refused':
		case 'input-edited':
		case 'composition-ended':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'input-pressed':
		case 'input-area-pressed':
		case 'submit-rendered':
		case 'list-enter-pressed':
		case 'trigger-pressed':
		case 'popup-focused':
		case 'clear-pressed': {
			return delegated(state, event, context, open);
		}
	}
}
