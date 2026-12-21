import type { BrnPointerType } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightCommands, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import type { BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import {
	brnAutocompleteComposing,
	brnAutocompleteInputEdited,
	brnAutocompleteKeyPressed,
	brnAutocompleteValueChanged,
} from './brn-autocomplete-input';
import {
	BRN_AUTOCOMPLETE_LIST_SETTLE,
	brnAutocompleteCompletes,
	brnAutocompleteHighlightOf,
	brnAutocompleteListed,
	brnAutocompleteRenderedOf,
	brnAutocompleteSettled,
} from './brn-autocomplete-list';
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
import {
	brnAutocompletePopupClosed,
	brnAutocompletePopupHidden,
	brnAutocompletePopupOpened,
} from './brn-autocomplete-popup';
import { brnAutocompleteRequeryResolved } from './brn-autocomplete-reindex';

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
		inputPlacement: 'beside-trigger',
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

function hovered<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'item-hovered'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	if (!event.moved) return brnAutocompleteStepped(state);
	const pointed: Open<Key, Value, Cause> = { ...state, modality: 'pointer' };
	if (!context.highlightItemOnHover) return brnAutocompleteStepped(pointed);
	const highlight = brnListHighlightOf(brnAutocompleteRenderedOf(state, context), event.key, 'pointer');
	if (highlight.kind === 'none') return brnAutocompleteStepped(pointed);
	return brnAutocompleteSettled(state, { ...pointed, highlight }, context, BRN_AUTOCOMPLETE_LIST_SETTLE);
}

function pointerLeftList(pointerType: BrnPointerType, to: BrnFilterPointerExit): boolean {
	return pointerType !== 'touch' && to === 'outside';
}

function left<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'items-left'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	const hoverOwns = state.highlight.kind === 'item' && state.highlight.reason === 'pointer' && !context.keepHighlight;
	if (!pointerLeftList(event.pointerType, event.to) || !hoverOwns) return brnAutocompleteStepped(state);
	return brnAutocompleteStepped(
		{ ...state, highlight: BRN_LIST_NO_HIGHLIGHT },
		brnListHighlightCommands(state.highlight, BRN_LIST_NO_HIGHLIGHT, 'pointer'),
	);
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
			kind: 'close-on-item-press',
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

function pointed<Key, Value, Cause>(step: Step<Key, Value, Cause>, cause: Cause): Step<Key, Value, Cause> {
	return {
		...step,
		commands: step.commands.map((command) =>
			command.type === 'report-highlight' ? { ...command, type: 'report-pointer-highlight', cause } : command,
		),
	};
}

function clearPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'clear-pressed'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnAutocompleteEditable(context)) return brnAutocompleteStepped(state);
	const clear: readonly BrnAutocompleteCommand<Key, Cause>[] =
		state.value === '' ? [] : [{ type: 'propose-value', value: '', reason: 'clear-press', cause: event.cause }];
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
		case 'value-refused': {
			return brnAutocompleteStepped({
				...state,
				typing: state.typing === 'typed' ? 'idle' : state.typing,
				submit: BRN_AUTOCOMPLETE_NO_SUBMIT,
			});
		}
		case 'input-edited': {
			if (event.composing) return brnAutocompleteComposing<Key, Value, Cause>(state, event.value, context);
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
			return pointed(
				whenOpen(state, (open) => hovered(open, event, context)),
				event.cause,
			);
		}
		case 'items-left': {
			return pointed(
				whenOpen(state, (open) => left(open, event, context)),
				event.cause,
			);
		}
		case 'item-pressed': {
			return itemPressed(state, event, context);
		}
		case 'item-link-pressed': {
			if (event.target === 'page' || state.kind !== 'open') return brnAutocompleteStepped(state);
			return brnAutocompleteRequesting(brnAutocompleteStepped<Key, Value, Cause>(state), {
				kind: 'close-on-item-press',
			});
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
			const resolved = brnAutocompleteRequeryResolved(state, event);
			const step = live(
				brnAutocompletePickEnded(
					brnAutocompleteDisarmed(brnAutocompleteOpeningAnswered(resolved.state, event), event),
					event,
				),
				event,
				context,
			);
			return resolved.commands.length === 0 ? step : { ...step, commands: [...resolved.commands, ...step.commands] };
		}
	}
}
