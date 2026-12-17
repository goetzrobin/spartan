import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnFieldDecision = BrnDecision;
export type BrnFieldValidationMode = 'onSubmit' | 'onBlur' | 'onChange';
export type BrnFieldNativeValidation = 'validated' | 'ignored';
export type BrnFieldReadPhase = 'revalidate' | 'resolved' | 'commit';
export type BrnFieldFormsStatus = 'valid' | 'invalid' | 'pending' | 'disabled';
export type BrnFieldControlRole = 'own' | 'governed';
export type BrnFieldFocus = { readonly kind: 'none' } | { readonly kind: 'focused'; readonly source: string };

export const BRN_FIELD_UNFOCUSED: BrnFieldFocus = { kind: 'none' };

export function brnFieldUnfocusedBy(focus: BrnFieldFocus, source: string): BrnFieldFocus {
	return focus.kind === 'focused' && focus.source === source ? BRN_FIELD_UNFOCUSED : focus;
}

export function brnFieldUnfocusedIf(focus: BrnFieldFocus, cleared: boolean): BrnFieldFocus {
	return cleared ? BRN_FIELD_UNFOCUSED : focus;
}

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

export type BrnFieldTrigger =
	| { readonly kind: 'mode'; readonly mode: BrnFieldValidationMode }
	| { readonly kind: 'rule'; readonly shows: BrnFieldShowErrors };

export interface BrnFieldNative {
	readonly present: boolean;
	readonly flags: BrnFieldValidityFlags;
	readonly message: string;
	readonly target: string;
}

export interface BrnFieldFormsFacts {
	readonly status: BrnFieldFormsStatus;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly submitted: boolean;
	readonly filled: boolean;
	readonly matched: boolean | null;
	readonly tracksSubmit: boolean;
	readonly errors: readonly BrnFieldIssue[];
	readonly control: object;
	readonly form: object | null;
}

export interface BrnFieldFormsBound {
	readonly control: object;
	readonly form: object | null;
}
