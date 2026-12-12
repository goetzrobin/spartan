import type { BrnCheckedState, BrnDecision } from '@spartan-ng/brain/core';

export type BrnCheckboxDataState = BrnCheckedState | 'indeterminate';
export type BrnCheckboxAriaChecked = 'true' | 'false' | 'mixed';
export type BrnCheckboxEnterKey = 'idle' | 'armed';

export type BrnCheckboxState<Indicator> =
	| { readonly kind: 'live'; readonly enterKey: BrnCheckboxEnterKey; readonly indicators: readonly Indicator[] }
	| { readonly kind: 'destroyed' };

export type BrnCheckboxEvent<Cause, Indicator> =
	| { readonly type: 'pressed'; readonly checked: boolean; readonly cause: Cause }
	| { readonly type: 'native-input-clicked'; readonly checked: boolean; readonly cause: Cause }
	| { readonly type: 'native-input-focused' }
	| { readonly type: 'enter-key-pressed' }
	| { readonly type: 'enter-key-released' }
	| { readonly type: 'button-blurred' }
	| { readonly type: 'indicator-added'; readonly indicator: Indicator }
	| { readonly type: 'indicator-removed'; readonly indicator: Indicator }
	| { readonly type: 'display-changed' }
	| { readonly type: 'toggle-requested'; readonly checked: boolean }
	| { readonly type: 'destroyed' };

export type BrnCheckboxOutsideEvent = never;

export type BrnCheckboxCommand<Cause, Indicator> =
	| { readonly type: 'propose-change'; readonly checked: boolean; readonly cause: Cause | null }
	| { readonly type: 'focus-button' }
	| { readonly type: 'submit-form' }
	| { readonly type: 'notify-indicators'; readonly indicators: readonly Indicator[] };

export type BrnCheckboxDecision = BrnDecision | 'proposed' | 'submitted';

export interface BrnCheckboxResult {
	readonly decision: BrnCheckboxDecision;
}

export interface BrnCheckboxStep<Cause, Indicator> {
	readonly state: BrnCheckboxState<Indicator>;
	readonly commands: readonly BrnCheckboxCommand<Cause, Indicator>[];
	readonly result: BrnCheckboxResult;
}

export function brnInitialCheckboxState<Indicator>(): BrnCheckboxState<Indicator> {
	return { kind: 'live', enterKey: 'idle', indicators: [] };
}
