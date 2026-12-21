import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import {
	type BrnComboboxChangeReason,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxInputMode,
	type BrnComboboxInputPlacement,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxLabelOf } from './brn-combobox-query';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

export function brnComboboxRestingInputMode<Key, Value>(
	placement: BrnComboboxInputPlacement,
	value: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxInputMode {
	if (context.inputValueSeeded) return 'seeded';
	switch (placement) {
		case 'in-popup': {
			return 'hidden-in-popup';
		}
		case 'beside-trigger': {
			return value.kind === 'single' ? 'mirrors-label' : 'user-query';
		}
	}
}

export function brnComboboxInputModeAfter<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	reason: BrnComboboxChangeReason,
	typed: boolean,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxInputMode {
	if (reason !== 'input-change') return brnComboboxRestingInputMode(state.inputPlacement, state.value, context);
	return typed && context.normalizeQuery(value) !== '' ? 'user-query' : state.inputMode;
}

export function brnComboboxInputRegistered<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	placement: BrnComboboxInputPlacement,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const resting = brnComboboxRestingInputMode(placement, state.value, context);
	const target = registeredInputValue(state, placement, resting, context);
	const inputMode = state.inputMode === 'user-query' && resting !== 'hidden-in-popup' ? 'user-query' : resting;
	if (state.inputPlacement === placement && state.inputMode === inputMode && target === state.inputValue) {
		return brnComboboxUnchanged(state);
	}
	const placed: Live<Key, Value, Cause> = { ...state, inputPlacement: placement, inputMode };
	const filled: readonly BrnComboboxCommand<Key, Value, Cause>[] =
		target === state.inputValue
			? []
			: [{ type: 'propose-input-value', value: target, reason: 'none', typed: false, cause: null }];
	const renamed: readonly BrnComboboxCommand<Key, Value, Cause>[] =
		state.inputPlacement === placement ? [] : [{ type: 'rename-triggers' }];
	return brnComboboxStepped(placed, [...filled, ...renamed]);
}

function registeredInputValue<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	placement: BrnComboboxInputPlacement,
	resting: BrnComboboxInputMode,
	context: BrnComboboxContext<Key, Value>,
): string {
	switch (resting) {
		case 'hidden-in-popup': {
			return '';
		}
		case 'mirrors-label': {
			return state.inputPlacement === placement ? state.inputValue : brnComboboxLabelOf(state.value, context);
		}
		case 'seeded':
		case 'user-query': {
			return state.inputValue;
		}
	}
}
