import type { BrnMs } from '@spartan-ng/brain/core';
import type {
	BrnFieldControlRole,
	BrnFieldDecision,
	BrnFieldFormsFacts,
	BrnFieldIssue,
	BrnFieldNative,
	BrnFieldNativeValidation,
	BrnFieldReadPhase,
	BrnFieldShowErrors,
	BrnFieldTrigger,
	BrnFieldValidationMode,
	BrnFieldValidityFlags,
} from './brn-field-basics';

export type {
	BrnFieldControlRole,
	BrnFieldDecision,
	BrnFieldFormsFacts,
	BrnFieldFormsStatus,
	BrnFieldIssue,
	BrnFieldNative,
	BrnFieldNativeValidation,
	BrnFieldReadPhase,
	BrnFieldShowErrors,
	BrnFieldSnapshot,
	BrnFieldTrigger,
	BrnFieldValidationMode,
	BrnFieldValidityFlags,
	BrnFieldValidityKey,
} from './brn-field-basics';

export type BrnFieldVerdict =
	| { readonly kind: 'unchecked' }
	| { readonly kind: 'valid' }
	| { readonly kind: 'pending' }
	| {
			readonly kind: 'invalid';
			readonly flags: BrnFieldValidityFlags;
			readonly errors: readonly BrnFieldIssue[];
	  };

export type BrnFieldSource = { readonly kind: 'native' } | ({ readonly kind: 'forms' } & BrnFieldFormsFacts);

export type BrnFieldInitialValue =
	{ readonly kind: 'uncaptured' } | { readonly kind: 'captured'; readonly value: unknown };

export type BrnFieldRegistration<Handle> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'registered';
			readonly source: string;
			readonly name: string | null;
			readonly handle: Handle;
			readonly disabled: boolean;
			readonly invalid: boolean;
	  };

export type BrnFieldCustomValidity =
	| { readonly kind: 'none' }
	| { readonly kind: 'installed'; readonly message: string; readonly displaced: string; readonly target: string };

export type BrnFieldRevealCause = 'submit' | 'request' | 'forms-submit';

export type BrnFieldReveal =
	{ readonly kind: 'hidden' } | { readonly kind: 'revealed'; readonly by: BrnFieldRevealCause };

export type BrnFieldRequired = 'suppressed' | 'enforced';

export type BrnFieldBlur = { readonly kind: 'none' } | { readonly kind: 'settling'; readonly value: unknown };

export interface BrnFieldActive<Handle> {
	readonly name: string | null;
	readonly disabledByInput: boolean;
	readonly invalidInput: boolean;
	readonly touchedInput: boolean | null;
	readonly dirtyInput: boolean | null;
	readonly modeInput: BrnFieldValidationMode | null;
	readonly showsInput: BrnFieldShowErrors | null;
	readonly debounceInput: BrnMs | null;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly reveal: BrnFieldReveal;
	readonly required: BrnFieldRequired;
	readonly source: BrnFieldSource;
	readonly validity: BrnFieldVerdict;
	readonly value: unknown;
	readonly seen: unknown;
	readonly initialValue: BrnFieldInitialValue;
	readonly control: BrnFieldRegistration<Handle>;
	readonly custom: BrnFieldCustomValidity;
	readonly blur: BrnFieldBlur;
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

export type BrnFieldPendingShown = 'previous' | 'pending';

export interface BrnFieldValidating<Handle> extends BrnFieldActive<Handle> {
	readonly kind: 'validating';
	readonly id: number;
	readonly candidate: unknown;
	readonly deferred: boolean;
	readonly shown: BrnFieldPendingShown;
}

export type BrnFieldLive<Handle> =
	BrnFieldIdle<Handle> | BrnFieldDebouncing<Handle> | BrnFieldCommitting<Handle> | BrnFieldValidating<Handle>;

export type BrnFieldState<Handle> = BrnFieldLive<Handle> | { readonly kind: 'destroyed' };

export interface BrnFieldContext {
	readonly native: BrnFieldNativeValidation;
	readonly externalInvalid: boolean;
	readonly fieldsetDisabled: boolean;
	readonly trigger: BrnFieldTrigger;
	readonly debounce: BrnMs;
}

export type BrnFieldEvent<Handle> =
	| { readonly type: 'name-input-changed'; readonly name: string | null }
	| { readonly type: 'disabled-input-changed'; readonly disabled: boolean }
	| { readonly type: 'invalid-input-changed'; readonly invalid: boolean }
	| { readonly type: 'touched-input-changed'; readonly touched: boolean | null }
	| { readonly type: 'dirty-input-changed'; readonly dirty: boolean | null }
	| { readonly type: 'validation-mode-input-changed'; readonly mode: BrnFieldValidationMode | null }
	| { readonly type: 'show-errors-input-changed'; readonly shows: BrnFieldShowErrors | null }
	| { readonly type: 'debounce-input-changed'; readonly debounce: BrnMs | null }
	| {
			readonly type: 'control-registered';
			readonly source: string;
			readonly role: BrnFieldControlRole;
			readonly name: string | null;
			readonly value: unknown;
			readonly filled: boolean;
			readonly disabled: boolean;
			readonly invalid: boolean;
			readonly handle: Handle;
	  }
	| { readonly type: 'control-unregistered'; readonly source: string }
	| { readonly type: 'control-renamed'; readonly source: string; readonly name: string | null }
	| { readonly type: 'control-disabled-changed'; readonly source: string; readonly disabled: boolean }
	| { readonly type: 'control-invalid-changed'; readonly source: string; readonly invalid: boolean }
	| { readonly type: 'control-focused'; readonly role: BrnFieldControlRole }
	| { readonly type: 'control-blurred'; readonly role: BrnFieldControlRole; readonly value: unknown }
	| { readonly type: 'render-passed'; readonly value: unknown }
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
	| { readonly type: 'form-submit-observed'; readonly source: string }
	| { readonly type: 'form-reset'; readonly value: unknown; readonly filled: boolean }
	| { readonly type: 'validation-requested'; readonly value: unknown }
	| { readonly type: 'wait-elapsed'; readonly value: unknown }
	| { readonly type: 'submit-wait-ended'; readonly value: unknown }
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

export type BrnFieldReportEvent<Handle> = Extract<
	BrnFieldEvent<Handle>,
	{
		readonly type:
			| 'control-registered'
			| 'control-unregistered'
			| 'control-renamed'
			| 'control-disabled-changed'
			| 'control-invalid-changed'
			| 'control-focused'
			| 'control-blurred'
			| 'control-value-observed'
			| 'control-value-dismissed'
			| 'control-value-changed'
			| 'control-committed'
			| 'forms-observed'
			| 'forms-released'
			| 'form-submitted'
			| 'form-submit-observed'
			| 'form-reset'
			| 'validation-requested';
	}
>;

export type BrnFieldReportOutsideEvent<Handle> = BrnFieldReportEvent<Handle>;

export type BrnFieldOutsideEvent<Handle> = BrnFieldReportEvent<Handle>;

export type BrnFieldCommand<Handle> =
	| { readonly type: 'start-timer'; readonly duration: BrnMs }
	| { readonly type: 'await-submit' }
	| { readonly type: 'await-render' }
	| { readonly type: 'cancel-timer' }
	| { readonly type: 'cancel-submit-wait' }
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
	| {
			readonly type: 'set-custom-validity';
			readonly message: string;
			readonly target: string;
			readonly control: BrnFieldRegistration<Handle>;
	  }
	| {
			readonly type: 'restore-custom-validity';
			readonly message: string;
			readonly displaced: string;
			readonly target: string;
			readonly control: BrnFieldRegistration<Handle>;
	  }
	| { readonly type: 'clear-form-error'; readonly name: string }
	| { readonly type: 'report-name'; readonly name: string | null };

export interface BrnFieldResult {
	readonly decision: BrnFieldDecision;
}

export interface BrnFieldStep<Handle> {
	readonly state: BrnFieldState<Handle>;
	readonly commands: readonly BrnFieldCommand<Handle>[];
	readonly result: BrnFieldResult;
}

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
		custom: { kind: 'none' },
		blur: { kind: 'none' },
		commits: 0,
	};
}
