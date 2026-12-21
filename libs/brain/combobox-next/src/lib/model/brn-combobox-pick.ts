import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_NOT_PICKING,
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
		request: { kind: 'press-highlighted', key },
	});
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

export function brnComboboxPickDisarmed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
): BrnComboboxLive<Key, Value, Cause> {
	if (state.kind !== 'open' || state.pick.kind === 'none') return state;
	return { ...state, pick: BRN_COMBOBOX_NOT_PICKING };
}
