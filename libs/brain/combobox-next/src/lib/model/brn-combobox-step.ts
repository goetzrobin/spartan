import type {
	BrnComboboxCloseReason,
	BrnComboboxCommand,
	BrnComboboxOpenReason,
	BrnComboboxState,
} from './brn-combobox-model';

export type BrnComboboxRequest =
	| { readonly kind: 'none' }
	| { readonly kind: 'open'; readonly reason: BrnComboboxOpenReason }
	| { readonly kind: 'close'; readonly reason: BrnComboboxCloseReason };

export type BrnComboboxStepRequest = BrnComboboxRequest | { readonly kind: 'press-highlighted' };

export const BRN_COMBOBOX_NO_REQUEST: BrnComboboxRequest = { kind: 'none' };
export const BRN_COMBOBOX_PRESS_HIGHLIGHTED: BrnComboboxStepRequest = { kind: 'press-highlighted' };

export interface BrnComboboxResult {
	readonly preventDefault: boolean;
	readonly stopPropagation: boolean;
	readonly request: BrnComboboxRequest;
}

export interface BrnComboboxStepResult extends Omit<BrnComboboxResult, 'request'> {
	readonly request: BrnComboboxStepRequest;
}

export interface BrnComboboxStep<Key, Value, Cause> {
	readonly state: BrnComboboxState<Key, Value, Cause>;
	readonly commands: readonly BrnComboboxCommand<Key, Value, Cause>[];
	readonly result: BrnComboboxStepResult;
}

export const BRN_COMBOBOX_PASSED: BrnComboboxResult = {
	preventDefault: false,
	stopPropagation: false,
	request: BRN_COMBOBOX_NO_REQUEST,
};
export const BRN_COMBOBOX_HANDLED: BrnComboboxResult = { ...BRN_COMBOBOX_PASSED, preventDefault: true };
export const BRN_COMBOBOX_CONSUMED: BrnComboboxResult = { ...BRN_COMBOBOX_HANDLED, stopPropagation: true };
export const BRN_COMBOBOX_STOPPED: BrnComboboxResult = { ...BRN_COMBOBOX_PASSED, stopPropagation: true };

export function brnComboboxRequesting<Key, Value, Cause>(
	step: BrnComboboxStep<Key, Value, Cause>,
	request: BrnComboboxStepRequest,
): BrnComboboxStep<Key, Value, Cause> {
	return request.kind === 'none' ? step : { ...step, result: { ...step.result, request } };
}

export function brnComboboxUnchanged<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
): BrnComboboxStep<Key, Value, Cause> {
	return { state, commands: [], result: BRN_COMBOBOX_PASSED };
}

export function brnComboboxStepped<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	commands: readonly BrnComboboxCommand<Key, Value, Cause>[] = [],
	result: BrnComboboxStepResult = BRN_COMBOBOX_PASSED,
): BrnComboboxStep<Key, Value, Cause> {
	return { state, commands, result };
}
