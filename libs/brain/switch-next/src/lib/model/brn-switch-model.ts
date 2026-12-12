import type { BrnCheckedState, BrnDecision } from '@spartan-ng/brain/core';

export type BrnSwitchSize = 'default' | 'sm';
export type BrnSwitchDataState = BrnCheckedState;

export type BrnSwitchState =
	{ readonly kind: 'live'; readonly toggleOnEnter: boolean } | { readonly kind: 'destroyed' };

export type BrnSwitchEvent<Cause> =
	| { readonly type: 'toggle-on-enter-input-changed'; readonly toggleOnEnter: boolean }
	| { readonly type: 'pressed'; readonly checked: boolean; readonly cause: Cause }
	| { readonly type: 'native-input-clicked'; readonly checked: boolean; readonly cause: Cause }
	| { readonly type: 'native-input-focused' }
	| { readonly type: 'enter-key-pressed' }
	| { readonly type: 'toggle-requested'; readonly checked: boolean }
	| { readonly type: 'destroyed' };

export type BrnSwitchOutsideEvent = never;

export type BrnSwitchCommand<Cause> =
	| { readonly type: 'propose-change'; readonly checked: boolean; readonly cause: Cause | null }
	| { readonly type: 'focus-button' };

export type BrnSwitchDecision = BrnDecision | 'proposed' | 'blocked';

export interface BrnSwitchResult {
	readonly decision: BrnSwitchDecision;
}

export interface BrnSwitchStep<Cause> {
	readonly state: BrnSwitchState;
	readonly commands: readonly BrnSwitchCommand<Cause>[];
	readonly result: BrnSwitchResult;
}

export const BRN_SWITCH_TOGGLE_ON_ENTER = true;

export function brnInitialSwitchState(toggleOnEnter: boolean): BrnSwitchState {
	return { kind: 'live', toggleOnEnter };
}
