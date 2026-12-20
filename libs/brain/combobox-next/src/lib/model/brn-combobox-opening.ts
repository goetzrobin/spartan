import type { BrnComboboxEvent, BrnComboboxLive } from './brn-combobox-model';

function brnComboboxKeepsOpening<Key, Value, Cause>(event: BrnComboboxEvent<Key, Value, Cause>): boolean {
	switch (event.type) {
		case 'popup-opened':
		case 'input-registered':
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'labels-changed': {
			return true;
		}
		case 'value-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-changed':
		case 'input-value-input-changed':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'input-area-pressed':
		case 'trigger-approached':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'clear-pressed':
		case 'chip-remove-pressed':
		case 'chip-key-pressed':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnComboboxOpeningAnswered<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
	event: BrnComboboxEvent<Key, Value, Cause>,
): BrnComboboxLive<Key, Value> {
	if (state.kind !== 'closed' || state.opening === 'none' || brnComboboxKeepsOpening(event)) return state;
	return { ...state, opening: 'none' };
}
