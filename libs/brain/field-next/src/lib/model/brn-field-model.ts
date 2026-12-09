import type { BrnMs } from '@spartan-ng/brain/core';

export type BrnFieldDecision = 'accepted' | 'ignored';
export type BrnFieldValidationMode = 'onSubmit' | 'onBlur' | 'onChange';
export type BrnFieldNativeValidation = 'validated' | 'ignored';
export type BrnFieldReadPhase = 'revalidate' | 'resolved' | 'commit';
export type BrnFieldFormsStatus = 'valid' | 'invalid' | 'pending' | 'disabled';

export interface BrnFieldValidityFlags {
	readonly badInput: boolean;
	readonly customError: boolean;
	readonly patternMismatch: boolean;
	readonly rangeOverflow: boolean;
	readonly rangeUnderflow: boolean;
	readonly stepMismatch: boolean;
	readonly tooLong: boolean;
	readonly tooShort: boolean;
	readonly typeMismatch: boolean;
	readonly valueMissing: boolean;
}

export type BrnFieldValidityKey = keyof BrnFieldValidityFlags;

export interface BrnFieldIssue {
	readonly key: string;
	readonly message: string;
}

export interface BrnFieldSnapshot {
	readonly valid: boolean;
	readonly invalid: boolean;
	readonly pending: boolean;
	readonly disabled: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly submitted: boolean;
	readonly errors: readonly string[];
}

export type BrnFieldShowErrors = (field: BrnFieldSnapshot) => boolean;

export interface BrnFieldNative {
	readonly present: boolean;
	readonly flags: BrnFieldValidityFlags;
	readonly message: string;
}

export type BrnFieldVerdict =
	| { readonly kind: 'unchecked' }
	| { readonly kind: 'valid' }
	| { readonly kind: 'pending' }
	| {
			readonly kind: 'invalid';
			readonly flags: BrnFieldValidityFlags;
			readonly errors: readonly BrnFieldIssue[];
	  };

export interface BrnFieldFormsFacts {
	readonly status: BrnFieldFormsStatus;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly submitted: boolean;
	readonly filled: boolean;
	readonly matched: boolean | null;
	readonly errors: readonly BrnFieldIssue[];
}

export type BrnFieldSource = { readonly kind: 'native' } | ({ readonly kind: 'forms' } & BrnFieldFormsFacts);

export type BrnFieldInitialValue =
	{ readonly kind: 'uncaptured' } | { readonly kind: 'captured'; readonly value: unknown };

export type BrnFieldRegistration<Handle> =
	| { readonly kind: 'none' }
	| { readonly kind: 'registered'; readonly source: string; readonly name: string | null; readonly handle: Handle };

export type BrnFieldCustomValidity =
	{ readonly kind: 'none' } | { readonly kind: 'installed'; readonly message: string; readonly displaced: string };

export interface BrnFieldActive<Handle> {
	readonly name: string | null;
	readonly disabledByInput: boolean;
	readonly invalidInput: boolean;
	readonly touchedInput: boolean | null;
	readonly dirtyInput: boolean | null;
	readonly modeInput: BrnFieldValidationMode | null;
	readonly debounce: BrnMs;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly submitted: boolean;
	readonly revealed: boolean;
	readonly markedDirty: boolean;
	readonly source: BrnFieldSource;
	readonly validity: BrnFieldVerdict;
	readonly value: unknown;
	readonly seen: unknown;
	readonly initialValue: BrnFieldInitialValue;
	readonly control: BrnFieldRegistration<Handle>;
	readonly custom: BrnFieldCustomValidity;
	readonly commits: number;
}

export interface BrnFieldIdle<Handle> extends BrnFieldActive<Handle> {
	readonly kind: 'idle';
}

export interface BrnFieldDebouncing<Handle> extends BrnFieldActive<Handle> {
	readonly kind: 'debouncing';
	readonly awaited: unknown;
}

export interface BrnFieldCommitting<Handle> extends BrnFieldActive<Handle> {
	readonly kind: 'committing';
}

export interface BrnFieldValidating<Handle> extends BrnFieldActive<Handle> {
	readonly kind: 'validating';
	readonly id: number;
	readonly candidate: unknown;
	readonly deferred: boolean;
}

export type BrnFieldLive<Handle> =
	BrnFieldIdle<Handle> | BrnFieldDebouncing<Handle> | BrnFieldCommitting<Handle> | BrnFieldValidating<Handle>;

export type BrnFieldState<Handle> = BrnFieldLive<Handle> | { readonly kind: 'destroyed' };

export interface BrnFieldContext {
	readonly native: BrnFieldNativeValidation;
	readonly externalInvalid: boolean;
	readonly fieldsetDisabled: boolean;
	readonly mode: BrnFieldValidationMode;
	readonly shows: BrnFieldShowErrors | null;
}

export type BrnFieldEvent<Handle> =
	| { readonly type: 'name-input-changed'; readonly name: string | null }
	| { readonly type: 'disabled-input-changed'; readonly disabled: boolean }
	| { readonly type: 'invalid-input-changed'; readonly invalid: boolean }
	| { readonly type: 'touched-input-changed'; readonly touched: boolean | null }
	| { readonly type: 'dirty-input-changed'; readonly dirty: boolean | null }
	| { readonly type: 'validation-mode-input-changed'; readonly mode: BrnFieldValidationMode | null }
	| { readonly type: 'debounce-input-changed'; readonly debounce: BrnMs }
	| {
			readonly type: 'control-registered';
			readonly source: string;
			readonly name: string | null;
			readonly value: unknown;
			readonly filled: boolean;
			readonly handle: Handle;
	  }
	| { readonly type: 'control-unregistered'; readonly source: string }
	| { readonly type: 'control-focused' }
	| { readonly type: 'control-disabled' }
	| { readonly type: 'control-blurred'; readonly value: unknown }
	| { readonly type: 'control-settled'; readonly value: unknown; readonly blurred: unknown }
	| {
			readonly type: 'control-value-observed';
			readonly source: string;
			readonly value: unknown;
			readonly filled: boolean;
	  }
	| { readonly type: 'control-value-dismissed'; readonly value: unknown }
	| { readonly type: 'control-value-changed'; readonly value: unknown; readonly filled: boolean }
	| { readonly type: 'control-committed'; readonly value: unknown; readonly deferred: boolean }
	| { readonly type: 'forms-observed'; readonly source: string; readonly facts: BrnFieldFormsFacts }
	| { readonly type: 'forms-released'; readonly source: string }
	| { readonly type: 'form-submitted'; readonly value: unknown }
	| { readonly type: 'form-reset'; readonly value: unknown; readonly filled: boolean }
	| { readonly type: 'validation-requested'; readonly value: unknown }
	| { readonly type: 'wait-elapsed'; readonly value: unknown }
	| {
			readonly type: 'validity-read';
			readonly id: number;
			readonly value: unknown;
			readonly phase: BrnFieldReadPhase;
			readonly native: BrnFieldNative;
	  }
	| { readonly type: 'validator-deferred'; readonly id: number; readonly native: BrnFieldNative }
	| {
			readonly type: 'validator-returned';
			readonly id: number;
			readonly errors: readonly string[];
			readonly native: BrnFieldNative;
	  }
	| { readonly type: 'validator-failed'; readonly id: number }
	| { readonly type: 'destroyed' };

export type BrnFieldOutsideEvent<Handle> = Extract<
	BrnFieldEvent<Handle>,
	{
		readonly type:
			| 'control-registered'
			| 'control-unregistered'
			| 'control-focused'
			| 'control-disabled'
			| 'control-blurred'
			| 'control-settled'
			| 'control-value-observed'
			| 'control-value-dismissed'
			| 'control-value-changed'
			| 'control-committed'
			| 'forms-observed'
			| 'forms-released'
			| 'form-submitted'
			| 'form-reset'
			| 'validation-requested';
	}
>;

export type BrnFieldCommand<Handle> =
	| { readonly type: 'start-timer'; readonly duration: BrnMs }
	| { readonly type: 'await-submit' }
	| { readonly type: 'cancel-timer' }
	| {
			readonly type: 'read-validity';
			readonly id: number;
			readonly value: unknown;
			readonly phase: BrnFieldReadPhase;
			readonly control: BrnFieldRegistration<Handle>;
	  }
	| {
			readonly type: 'run-validator';
			readonly id: number;
			readonly value: unknown;
			readonly control: BrnFieldRegistration<Handle>;
	  }
	| { readonly type: 'set-custom-validity'; readonly message: string; readonly control: BrnFieldRegistration<Handle> }
	| {
			readonly type: 'restore-custom-validity';
			readonly message: string;
			readonly displaced: string;
			readonly control: BrnFieldRegistration<Handle>;
	  }
	| { readonly type: 'clear-form-error'; readonly name: string };

export interface BrnFieldResult {
	readonly decision: BrnFieldDecision;
}

export interface BrnFieldStep<Handle> {
	readonly state: BrnFieldState<Handle>;
	readonly commands: readonly BrnFieldCommand<Handle>[];
	readonly result: BrnFieldResult;
}

export function brnInitialFieldState<Handle>(debounce: BrnMs): BrnFieldState<Handle> {
	return {
		kind: 'idle',
		name: null,
		disabledByInput: false,
		invalidInput: false,
		touchedInput: null,
		dirtyInput: null,
		modeInput: null,
		debounce,
		touched: false,
		dirty: false,
		filled: false,
		focused: false,
		submitted: false,
		revealed: false,
		markedDirty: false,
		source: { kind: 'native' },
		validity: { kind: 'unchecked' },
		value: null,
		seen: null,
		initialValue: { kind: 'uncaptured' },
		control: { kind: 'none' },
		custom: { kind: 'none' },
		commits: 0,
	};
}
