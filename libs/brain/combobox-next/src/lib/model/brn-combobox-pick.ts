import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_NOT_PICKING,
	BRN_COMBOBOX_PRESS_HIGHLIGHTED,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxState,
	type BrnComboboxStep,
	brnComboboxStepped,
} from './brn-combobox-model';

export function brnComboboxPicking<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	key: Key,
	cause: Cause,
): BrnComboboxStep<Key, Value, Cause> {
	return brnComboboxStepped({ ...state, pick: { kind: 'clicking', key, cause } }, [], {
		...BRN_COMBOBOX_CONSUMED,
		request: BRN_COMBOBOX_PRESS_HIGHLIGHTED,
	});
}

export function brnComboboxPressing<Key, Value, Cause>(state: BrnComboboxState<Key, Value, Cause>): Key | null {
	return state.kind === 'open' && state.pick.kind === 'clicking' ? state.pick.key : null;
}

export function brnComboboxPressCause<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	key: Key,
): Cause | null {
	return state.kind === 'open' && state.pick.kind === 'clicking' && state.pick.key === key ? state.pick.cause : null;
}

export function brnComboboxPickedEvent<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
): BrnComboboxEvent<Key, Value, Cause> {
	if (event.type !== 'item-pressed') return event;
	const cause = brnComboboxPressCause(state, event.key);
	return cause === null ? event : { ...event, cause };
}

function disarms<Key, Value, Cause>(event: BrnComboboxEvent<Key, Value, Cause>): boolean {
	switch (event.type) {
		case 'item-pressed':
		case 'input-edited':
		case 'key-pressed':
		case 'clear-pressed':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'popup-closed':
		case 'popup-hidden':
		case 'item-hovered':
		case 'item-link-pressed': {
			return true;
		}
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'labels-changed':
		case 'value-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-changed':
		case 'input-value-input-changed':
		case 'composition-ended':
		case 'chip-key-pressed':
		case 'input-registered':
		case 'input-area-pressed':
		case 'trigger-key-pressed':
		case 'trigger-approached':
		case 'items-left':
		case 'list-enter-pressed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'chip-remove-pressed':
		case 'popup-opened':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnComboboxPickDisarmed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
): BrnComboboxLive<Key, Value, Cause> {
	if (state.kind !== 'open' || state.pick.kind === 'none') return state;
	const removed = event.type === 'item-removed' && event.key === state.pick.key;
	if (!removed && !disarms(event)) return state;
	return { ...state, pick: BRN_COMBOBOX_NOT_PICKING };
}
