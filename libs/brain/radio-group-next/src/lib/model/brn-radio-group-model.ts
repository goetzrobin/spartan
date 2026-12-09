export type BrnRadioGroupState<Radio> =
	| { readonly kind: 'resting'; readonly focused: Radio | null }
	| { readonly kind: 'navigating'; readonly focused: Radio | null }
	| { readonly kind: 'destroyed' };

export interface BrnRadioFacts<Radio, Value> {
	readonly radio: Radio;
	readonly value: Value;
	readonly blocked: boolean;
}

export type BrnRadioGroupEvent<Radio, Value, Cause> =
	| { readonly type: 'arrow-key-pressed' }
	| { readonly type: 'arrow-key-released' }
	| { readonly type: 'radio-focused'; readonly facts: BrnRadioFacts<Radio, Value>; readonly cause: Cause }
	| { readonly type: 'radio-pressed'; readonly facts: BrnRadioFacts<Radio, Value>; readonly cause: Cause }
	| { readonly type: 'native-input-clicked'; readonly facts: BrnRadioFacts<Radio, Value>; readonly cause: Cause }
	| { readonly type: 'native-input-focused'; readonly facts: BrnRadioFacts<Radio, Value> }
	| { readonly type: 'radio-disabled'; readonly radio: Radio }
	| { readonly type: 'focus-left' }
	| { readonly type: 'select-requested'; readonly value: Value }
	| { readonly type: 'destroyed' };

export type BrnRadioGroupOutsideEvent = never;

export type BrnRadioGroupCommand<Radio, Value, Cause> =
	| { readonly type: 'propose-change'; readonly value: Value; readonly cause: Cause | null }
	| { readonly type: 'focus-radio'; readonly radio: Radio }
	| { readonly type: 'report-focus-lost' };

export type BrnRadioGroupDecision = 'proposed' | 'accepted' | 'ignored';

export interface BrnRadioGroupResult {
	readonly decision: BrnRadioGroupDecision;
}

export interface BrnRadioGroupStep<Radio, Value, Cause> {
	readonly state: BrnRadioGroupState<Radio>;
	readonly commands: readonly BrnRadioGroupCommand<Radio, Value, Cause>[];
	readonly result: BrnRadioGroupResult;
}

export function brnInitialRadioGroupState<Radio>(): BrnRadioGroupState<Radio> {
	return { kind: 'resting', focused: null };
}
