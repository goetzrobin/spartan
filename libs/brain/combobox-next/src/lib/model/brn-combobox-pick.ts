import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_NOT_PICKING,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxPick,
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

export function brnComboboxPressedCause<Key, Cause>(pick: BrnComboboxPick<Key, Cause>, key: Key, cause: Cause): Cause {
	return pick.kind === 'clicking' && pick.key === key ? pick.cause : cause;
}

export function brnComboboxPickOf<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
): BrnComboboxPick<Key, Cause> {
	return state.kind === 'open' ? state.pick : BRN_COMBOBOX_NOT_PICKING;
}

export function brnComboboxPickDisarmed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
): BrnComboboxLive<Key, Value, Cause> {
	if (state.kind !== 'open' || state.pick.kind === 'none') return state;
	return { ...state, pick: BRN_COMBOBOX_NOT_PICKING };
}
