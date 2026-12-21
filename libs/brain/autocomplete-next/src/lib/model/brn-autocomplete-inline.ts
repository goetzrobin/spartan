import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import {
	brnAutocompleteHiddenInputAutofilled,
	brnAutocompleteHiddenInputFocused,
} from './brn-autocomplete-hidden-input';
import {
	BRN_AUTOCOMPLETE_NOT_CLICKING,
	BRN_AUTOCOMPLETE_OPENING_SETTLED,
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteFocus,
	type BrnAutocompleteInline,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteState,
	type BrnAutocompleteStep,
	type BrnAutocompleteStepRequest,
	type BrnAutocompleteStepResult,
	brnAutocompleteBaseOf,
	brnAutocompleteRequesting,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { brnAutocompleteReindexFlushed } from './brn-autocomplete-reindex';

type Inline<Key, Value, Cause> = BrnAutocompleteInline<Key, Value, Cause>;
type Open<Key, Value, Cause> = BrnAutocompleteOpen<Key, Value, Cause>;
type Live<Key, Value, Cause> = BrnAutocompleteLive<Key, Value, Cause>;
type Event<Key, Value, Cause> = BrnAutocompleteEvent<Key, Value, Cause>;
type Context<Key, Value> = BrnAutocompleteContext<Key, Value>;

export type BrnAutocompleteInlineRequest<Key> =
	{ readonly kind: 'none' } | { readonly kind: 'press-highlighted'; readonly key: Key };

export interface BrnAutocompleteInlineStep<Key, Value, Cause> {
	readonly state: BrnAutocompleteState<Key, Value, Cause>;
	readonly commands: readonly BrnAutocompleteCommand<Key, Cause>[];
	readonly result: Omit<BrnAutocompleteStepResult<Key>, 'request'> & {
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
		highlight: state.highlight,
		modality: state.modality,
		pick: state.pick,
		reindex: state.reindex,
		opening: BRN_AUTOCOMPLETE_OPENING_SETTLED,
	};
}

function inlineRequest<Key>(request: BrnAutocompleteStepRequest<Key>): BrnAutocompleteInlineRequest<Key> {
	switch (request.kind) {
		case 'none':
		case 'open':
		case 'close': {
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
				...brnAutocompleteBaseOf(open),
				highlight: open.highlight,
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
	const gated: Context<Key, Value> =
		state.focus === 'outside' && context.autoHighlight !== 'always' ? { ...context, autoHighlight: 'off' } : context;
	return backInline(state, open(asOpen(state), event, gated));
}

function focused<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	focus: BrnAutocompleteFocus,
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	return inlineStepped(state.focus === focus ? state : { ...state, focus });
}

function leftInline<Key, Value, Cause>(state: Inline<Key, Value, Cause>): BrnAutocompleteInlineStep<Key, Value, Cause> {
	return inlineStepped<Key, Value, Cause>(
		{ kind: 'closed', ...brnAutocompleteBaseOf(state), typing: 'idle', completion: '', opening: 'none' },
		[
			...brnAutocompleteReindexFlushed<Key, Cause>(state.reindex, state.highlight),
			...brnListHighlightCommands(state.highlight, BRN_LIST_NO_HIGHLIGHT, 'none'),
		],
	);
}

export function brnAutocompleteInlineEntered<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	inline: boolean,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (!inline) return brnAutocompleteStepped(state);
	const entered = (
		highlight: Inline<Key, Value, Cause>['highlight'],
		carried: Pick<Inline<Key, Value, Cause>, 'modality' | 'pick'>,
		commands: readonly BrnAutocompleteCommand<Key, Cause>[],
	): BrnAutocompleteStep<Key, Value, Cause> =>
		brnAutocompleteStepped<Key, Value, Cause>(
			{
				kind: 'inline',
				...brnAutocompleteBaseOf(state),
				highlight,
				modality: carried.modality,
				pick: carried.pick,
				reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
			},
			commands,
		);
	const fresh: Pick<Inline<Key, Value, Cause>, 'modality' | 'pick'> = {
		modality: 'pointer',
		pick: BRN_AUTOCOMPLETE_NOT_CLICKING,
	};
	const closing = (step: BrnAutocompleteStep<Key, Value, Cause>): BrnAutocompleteStep<Key, Value, Cause> =>
		brnAutocompleteRequesting(step, { kind: 'close', reason: 'none' });
	switch (state.kind) {
		case 'closed': {
			const step = entered(BRN_LIST_NO_HIGHLIGHT, fresh, []);
			return state.opening === 'none' ? step : closing(step);
		}
		case 'open': {
			return closing(
				entered(
					state.highlight,
					{ modality: state.modality, pick: state.pick },
					brnAutocompleteReindexFlushed<Key, Cause>(state.reindex, state.highlight),
				),
			);
		}
		case 'closing': {
			return closing(entered(state.highlight, fresh, []));
		}
	}
}

export function brnAutocompleteInlineNext<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	event: Event<Key, Value, Cause>,
	context: Context<Key, Value>,
	open: BrnAutocompleteOpenPath<Key, Value, Cause>,
): BrnAutocompleteInlineStep<Key, Value, Cause> {
	switch (event.type) {
		case 'inline-changed': {
			return event.inline ? inlineStepped(state) : leftInline(state);
		}
		case 'input-focused': {
			return focused(state, 'inside');
		}
		case 'hidden-input-autofilled': {
			const step = brnAutocompleteHiddenInputAutofilled(state, event.value, event.cause, context);
			return inlineStepped(step.state, step.commands);
		}
		case 'hidden-input-focused': {
			const step = brnAutocompleteHiddenInputFocused(state);
			return inlineStepped(step.state, step.commands);
		}
		case 'input-blurred':
		case 'input-removed': {
			return focused(state, 'outside');
		}
		case 'disabled-changed': {
			return event.disabled ? focused(state, 'outside') : inlineStepped(state);
		}
		case 'popup-opened':
		case 'popup-closed':
		case 'popup-hidden':
		case 'input-pressed': {
			return inlineStepped(state);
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
		case 'value-refused':
		case 'input-edited':
		case 'composition-ended':
		case 'input-registered':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'key-pressed':
		case 'list-enter-pressed':
		case 'trigger-pressed':
		case 'clear-pressed': {
			return delegated(state, event, context, open);
		}
	}
}
