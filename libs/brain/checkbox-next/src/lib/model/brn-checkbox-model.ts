export type BrnCheckboxDataState = 'checked' | 'unchecked' | 'indeterminate';
export type BrnCheckboxAriaChecked = 'true' | 'false' | 'mixed';
export type BrnCheckboxEnterKey = 'idle' | 'armed';

export type BrnCheckboxState =
	{ readonly kind: 'live'; readonly enterKey: BrnCheckboxEnterKey } | { readonly kind: 'destroyed' };

export interface BrnCheckboxContext {
	readonly checked: boolean;
}

export type BrnCheckboxEvent<Cause> =
	| { readonly type: 'pressed'; readonly cause: Cause }
	| { readonly type: 'native-input-clicked'; readonly cause: Cause }
	| { readonly type: 'native-input-focused' }
	| { readonly type: 'enter-key-pressed' }
	| { readonly type: 'enter-key-released' }
	| { readonly type: 'toggle-requested' }
	| { readonly type: 'destroyed' };

export type BrnCheckboxOutsideEvent = never;

export type BrnCheckboxCommand<Cause> =
	| { readonly type: 'propose-change'; readonly checked: boolean; readonly cause: Cause | null }
	| { readonly type: 'focus-button' }
	| { readonly type: 'submit-form' };

export type BrnCheckboxDecision = 'proposed' | 'submitted' | 'accepted' | 'ignored';

export interface BrnCheckboxResult {
	readonly decision: BrnCheckboxDecision;
}

export interface BrnCheckboxStep<Cause> {
	readonly state: BrnCheckboxState;
	readonly commands: readonly BrnCheckboxCommand<Cause>[];
	readonly result: BrnCheckboxResult;
}

export const BRN_INITIAL_CHECKBOX_STATE: BrnCheckboxState = { kind: 'live', enterKey: 'idle' };
