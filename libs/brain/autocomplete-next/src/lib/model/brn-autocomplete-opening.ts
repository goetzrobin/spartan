import type { BrnAutocompleteEvent, BrnAutocompleteLive } from './brn-autocomplete-model';

export function brnAutocompleteOpeningAnswered<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
): BrnAutocompleteLive<Key, Value, Cause> {
	if (state.kind !== 'closed' || state.opening === 'none') return state;
	switch (event.type) {
		case 'value-taken':
		case 'popup-opened':
		case 'input-registered':
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'items-ordered':
		case 'matching-changed':
		case 'mode-changed':
		case 'inline-changed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'submit-rendered':
		case 'input-focused':
		case 'input-blurred':
		case 'input-removed':
		case 'popup-focused':
		case 'disabled-changed': {
			return state;
		}
		case 'read-only-changed':
		case 'value-changed':
		case 'value-refused':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'input-pressed':
		case 'input-area-pressed':
		case 'trigger-pressed':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'clear-pressed':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return { ...state, opening: 'none' };
		}
	}
}
