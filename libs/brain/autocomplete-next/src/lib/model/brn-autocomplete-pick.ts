import {
	BRN_AUTOCOMPLETE_CONSUMED,
	BRN_AUTOCOMPLETE_NOT_CLICKING,
	BRN_AUTOCOMPLETE_NO_SUBMIT,
	BRN_AUTOCOMPLETE_PASSED,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { type BrnAutocompleteSubmitting, brnAutocompleteSubmitting } from './brn-autocomplete-submit';

export type BrnAutocompletePickedBy = 'press' | 'key';

export function brnAutocompleteEditable<Key, Value>(context: BrnAutocompleteContext<Key, Value>): boolean {
	return !context.disabled && !context.readOnly;
}

function submittingOf<Key, Value, Cause>(
	state: BrnAutocompleteOpen<Key, Value, Cause>,
	value: string,
	proposes: boolean,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteSubmitting<Key, Cause> {
	if (!context.submitOnItemClick) return { submit: BRN_AUTOCOMPLETE_NO_SUBMIT, commands: [] };
	return proposes
		? { submit: { kind: 'awaiting-value', value }, commands: [] }
		: brnAutocompleteSubmitting(state, value);
}

export function brnAutocompletePicked<Key, Value, Cause>(
	state: BrnAutocompleteOpen<Key, Value, Cause>,
	key: Key,
	cause: Cause,
	by: BrnAutocompletePickedBy,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	const entry = state.entries.find((candidate) => candidate.key === key);
	if (entry === undefined || entry.disabled || !brnAutocompleteEditable(context)) {
		return brnAutocompleteStepped(state, [], BRN_AUTOCOMPLETE_CONSUMED);
	}
	const proposes = state.value !== entry.label;
	const fill: readonly BrnAutocompleteCommand<Key, Cause>[] = proposes
		? [{ type: 'propose-value', value: entry.label, reason: 'item-press', cause }]
		: [];
	const submitting = submittingOf(state, entry.label, proposes, context);
	const picked: BrnAutocompleteOpen<Key, Value, Cause> = {
		...state,
		completion: proposes ? state.completion : '',
		submit: submitting.submit,
		pick: by === 'key' ? { kind: 'clicking', key, cause } : BRN_AUTOCOMPLETE_NOT_CLICKING,
	};
	return brnAutocompleteStepped(picked, [...fill, ...submitting.commands], {
		...(by === 'key' ? BRN_AUTOCOMPLETE_CONSUMED : BRN_AUTOCOMPLETE_PASSED),
		request: by === 'key' ? { kind: 'press-highlighted', key } : { kind: 'close', reason: 'item-press' },
	});
}

export function brnAutocompleteDisarmed<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
): BrnAutocompleteLive<Key, Value, Cause> {
	if (state.submit.kind === 'idle') return state;
	switch (event.type) {
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'clear-pressed':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'list-enter-pressed': {
			return { ...state, submit: BRN_AUTOCOMPLETE_NO_SUBMIT };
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
		case 'input-registered':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'popup-opened':
		case 'popup-closed':
		case 'popup-hidden':
		case 'inline-changed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'submit-rendered':
		case 'input-blurred':
		case 'input-removed':
		case 'disabled-changed':
		case 'destroyed': {
			return state;
		}
	}
}

export function brnAutocompletePickEnded<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
): BrnAutocompleteLive<Key, Value, Cause> {
	if (state.kind !== 'open' || state.pick.kind === 'none') return state;
	switch (event.type) {
		case 'item-link-pressed':
		case 'item-hovered':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'clear-pressed':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'list-enter-pressed': {
			return { ...state, pick: BRN_AUTOCOMPLETE_NOT_CLICKING };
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
		case 'input-registered':
		case 'items-left':
		case 'item-pressed':
		case 'popup-opened':
		case 'popup-closed':
		case 'popup-hidden':
		case 'inline-changed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'submit-rendered':
		case 'input-blurred':
		case 'input-removed':
		case 'disabled-changed':
		case 'destroyed': {
			return state;
		}
	}
}
