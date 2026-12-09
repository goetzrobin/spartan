import type { BrnFieldState } from './brn-field-model';

export function brnInitialFieldState<Handle>(): BrnFieldState<Handle> {
	return {
		kind: 'idle',
		name: null,
		disabledByInput: false,
		invalidInput: false,
		touchedInput: null,
		dirtyInput: null,
		modeInput: null,
		showsInput: null,
		debounceInput: null,
		fieldsetDisabled: false,
		formErrors: [],
		formTrigger: null,
		touched: false,
		dirty: false,
		filled: false,
		focused: false,
		reveal: { kind: 'hidden' },
		required: 'suppressed',
		source: { kind: 'native' },
		validity: { kind: 'unchecked' },
		value: null,
		seen: null,
		initialValue: { kind: 'uncaptured' },
		control: { kind: 'none' },
		forced: [],
		custom: { kind: 'none' },
		blur: { kind: 'none' },
		commits: 0,
	};
}
