export type BrnSwitchSize = 'default' | 'sm';
export type BrnSwitchDataState = 'checked' | 'unchecked';

export type BrnSwitchState = { readonly kind: 'live' } | { readonly kind: 'destroyed' };

export interface BrnSwitchContext {
	readonly checked: boolean;
	readonly toggleOnEnter: boolean;
}

export type BrnSwitchEvent<Cause> =
	| { readonly type: 'pressed'; readonly cause: Cause }
	| { readonly type: 'native-input-clicked'; readonly cause: Cause }
	| { readonly type: 'enter-key-pressed' }
	| { readonly type: 'toggle-requested' }
	| { readonly type: 'destroyed' };

export type BrnSwitchOutsideEvent = never;

export type BrnSwitchCommand<Cause> = {
	readonly type: 'propose-change';
	readonly checked: boolean;
	readonly cause: Cause | null;
};

export type BrnSwitchDecision = 'proposed' | 'blocked' | 'ignored';

export interface BrnSwitchResult {
	readonly decision: BrnSwitchDecision;
}

export interface BrnSwitchStep<Cause> {
	readonly state: BrnSwitchState;
	readonly commands: readonly BrnSwitchCommand<Cause>[];
	readonly result: BrnSwitchResult;
}

export const BRN_SWITCH_INITIAL_STATE: BrnSwitchState = { kind: 'live' };

export const BRN_SWITCH_TOGGLE_ON_ENTER = true;
