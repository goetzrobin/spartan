export type BrnFormControlMode = 'uncontrolled' | 'controlled';
export type BrnFormControlDecision = 'accepted' | 'ignored';
export type BrnFormControlChangeReason = 'none';

export type BrnFormControlFocus =
	{ readonly kind: 'blurred' } | { readonly kind: 'focused'; readonly visible: boolean };

export type BrnFormControlPending<Value> =
	{ readonly kind: 'none' } | { readonly kind: 'proposed'; readonly id: number; readonly value: Value };

export interface BrnFormControlFields<Value, Change, Touch> {
	readonly value: Value;
	readonly initialValue: Value;
	readonly mode: BrnFormControlMode;
	readonly disabledByInput: boolean;
	readonly disabledByForm: boolean;
	readonly readonly: boolean;
	readonly touched: boolean;
	readonly focus: BrnFormControlFocus;
	readonly pending: BrnFormControlPending<Value>;
	readonly proposals: number;
	readonly labelId: string | null;
	readonly changeListener: Change | null;
	readonly touchListener: Touch | null;
}

export type BrnFormControlState<Value, Change, Touch> =
	| ({ readonly kind: 'configuring' } & BrnFormControlFields<Value, Change, Touch>)
	| ({ readonly kind: 'ready' } & BrnFormControlFields<Value, Change, Touch>)
	| ({ readonly kind: 'destroyed' } & BrnFormControlFields<Value, Change, Touch>);

export interface BrnFormControlContext<Value> {
	equal(a: Value, b: Value): boolean;
}

export type BrnFormControlEvent<Value, Cause, Change, Touch> =
	| { readonly type: 'value-input-changed'; readonly value: Value | undefined }
	| { readonly type: 'default-value-input-changed'; readonly value: Value }
	| { readonly type: 'disabled-input-changed'; readonly disabled: boolean }
	| { readonly type: 'readonly-input-changed'; readonly readonly: boolean }
	| { readonly type: 'id-input-changed' }
	| { readonly type: 'initialised' }
	| { readonly type: 'rendered' }
	| { readonly type: 'label-resolved'; readonly labelId: string | null }
	| { readonly type: 'form-value-written'; readonly value: Value }
	| { readonly type: 'form-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'form-change-registered'; readonly listener: Change }
	| { readonly type: 'form-touch-registered'; readonly listener: Touch }
	| { readonly type: 'change-proposed'; readonly value: Value; readonly cause: Cause | null }
	| { readonly type: 'change-canceled'; readonly id: number }
	| { readonly type: 'change-announced'; readonly id: number }
	| { readonly type: 'program-value-set'; readonly value: Value }
	| { readonly type: 'focused'; readonly visible: boolean }
	| { readonly type: 'blurred' }
	| { readonly type: 'destroyed' };

export type BrnFormControlOutsideEvent<Value, Cause, Change, Touch> = Extract<
	BrnFormControlEvent<Value, Cause, Change, Touch>,
	{ readonly type: 'change-proposed' | 'program-value-set' }
>;

export type BrnFormControlCommand<Value, Cause, Change, Touch> =
	| { readonly type: 'announce-change'; readonly id: number; readonly value: Value; readonly cause: Cause | null }
	| { readonly type: 'emit-change'; readonly value: Value }
	| { readonly type: 'report-change'; readonly listener: Change; readonly value: Value }
	| { readonly type: 'emit-touched' }
	| { readonly type: 'report-touched'; readonly listener: Touch }
	| { readonly type: 'resolve-label' }
	| { readonly type: 'mark-label'; readonly disabled: boolean };

export interface BrnFormControlResult {
	readonly decision: BrnFormControlDecision;
}

export interface BrnFormControlStep<Value, Cause, Change, Touch> {
	readonly state: BrnFormControlState<Value, Change, Touch>;
	readonly commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[];
	readonly result: BrnFormControlResult;
}

export function brnInitialFormControlState<Value, Change, Touch>(
	value: Value,
): BrnFormControlState<Value, Change, Touch> {
	return {
		kind: 'configuring',
		value,
		initialValue: value,
		mode: 'uncontrolled',
		disabledByInput: false,
		disabledByForm: false,
		readonly: false,
		touched: false,
		focus: { kind: 'blurred' },
		pending: { kind: 'none' },
		proposals: 0,
		labelId: null,
		changeListener: null,
		touchListener: null,
	};
}
