import type {
	BrnComboboxCloseReason,
	BrnComboboxCommand,
	BrnComboboxEvent,
	BrnComboboxOpenReason,
	BrnComboboxState,
} from './brn-combobox-model';

export type BrnComboboxRequest =
	| { readonly kind: 'none' }
	| { readonly kind: 'open'; readonly reason: BrnComboboxOpenReason }
	| { readonly kind: 'close'; readonly reason: BrnComboboxCloseReason };

export type BrnComboboxStepRequest<Key> =
	BrnComboboxRequest | { readonly kind: 'press-highlighted'; readonly key: Key };

export type BrnComboboxPressRequest<Key, Cause> =
	BrnComboboxStepRequest<Key> | { readonly kind: 'item-press-close'; readonly cause: Cause };

export const BRN_COMBOBOX_NO_REQUEST: BrnComboboxRequest = { kind: 'none' };

export interface BrnComboboxResult {
	readonly preventDefault: boolean;
	readonly stopPropagation: boolean;
	readonly request: BrnComboboxRequest;
}

export interface BrnComboboxStepResult<Key> extends Omit<BrnComboboxResult, 'request'> {
	readonly request: BrnComboboxStepRequest<Key>;
}

export interface BrnComboboxPressResult<Key, Cause> extends Omit<BrnComboboxResult, 'request'> {
	readonly request: BrnComboboxPressRequest<Key, Cause>;
}

export interface BrnComboboxStep<Key, Value, Cause> {
	readonly state: BrnComboboxState<Key, Value, Cause>;
	readonly commands: readonly BrnComboboxCommand<Key, Value, Cause>[];
	readonly result: BrnComboboxPressResult<Key, Cause>;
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
	request: BrnComboboxPressRequest<Key, Cause>,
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
	result: BrnComboboxPressResult<Key, Cause> = BRN_COMBOBOX_PASSED,
): BrnComboboxStep<Key, Value, Cause> {
	return { state, commands, result };
}

export type BrnComboboxPickingEvent<Key, Value, Cause> = Extract<
	BrnComboboxEvent<Key, Value, Cause>,
	{ readonly type: 'key-pressed' | 'list-enter-pressed' | 'item-pressed' | 'item-link-pressed' }
>;

export type BrnComboboxPlainEvent<Key, Value, Cause> = Exclude<
	BrnComboboxEvent<Key, Value, Cause>,
	BrnComboboxPickingEvent<Key, Value, Cause>
>;

export function brnComboboxPlainResult<Key, Cause>(result: BrnComboboxPressResult<Key, Cause>): BrnComboboxResult {
	const request = result.request;
	switch (request.kind) {
		case 'none':
		case 'open':
		case 'close': {
			return { ...result, request };
		}
		case 'press-highlighted':
		case 'item-press-close': {
			throw new RangeError(
				'BrnCombobox: an event that cannot press an item asked for an item press or its close. ' +
					'Only key, list Enter and item events press items. Fix: send the event with `send`, not `sendPlain`.',
			);
		}
	}
}
