import type { BrnDecision } from '@spartan-ng/brain/core';
import type { BrnFormControlChangeReason, BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';
import type { BrnPopoverOwnerOpenReason } from '@spartan-ng/brain/popover-next';

export type BrnDatePickerTextState =
	| { readonly kind: 'showing' }
	| { readonly kind: 'focused' }
	| { readonly kind: 'editing'; readonly text: string }
	| { readonly kind: 'proposing'; readonly text: string; readonly focused: boolean }
	| { readonly kind: 'awaiting-owner'; readonly text: string; readonly focused: boolean }
	| { readonly kind: 'rejected'; readonly text: string; readonly focused: boolean };

export type BrnDatePickerParsed<Value> =
	{ readonly kind: 'empty' } | { readonly kind: 'parsed'; readonly value: Value } | { readonly kind: 'invalid' };

export type BrnDatePickerOutOfRange = 'refuse' | 'accept';

export type BrnDatePickerTextEvent<Value, Cause> =
	| { readonly type: 'input-focused' }
	| { readonly type: 'input-edited'; readonly text: string }
	| { readonly type: 'input-pressed'; readonly cause: Cause }
	| { readonly type: 'arrow-down-pressed'; readonly cause: Cause }
	| { readonly type: 'enter-pressed'; readonly cause: Cause }
	| { readonly type: 'input-blurred'; readonly cause: Cause }
	| { readonly type: 'clear-pressed'; readonly cause: Cause }
	| { readonly type: 'value-changed' }
	| { readonly type: 'proposal-settled'; readonly taken: boolean }
	| { readonly type: 'render-passed' }
	| {
			readonly type: 'date-picked';
			readonly value: Value | null;
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle;
	  }
	| { readonly type: 'pick-settled'; readonly taken: boolean; readonly cause: Cause };

export type BrnDatePickerTextOutsideEvent = never;

export type BrnDatePickerChangeReason = Extract<BrnFormControlChangeReason, 'input-change' | 'clear-press'>;

export type BrnDatePickerOpenReason = Extract<BrnPopoverOwnerOpenReason, 'input-press' | 'list-navigation'>;

export type BrnDatePickerTextCommand<Value, Cause> =
	| {
			readonly type: 'propose-value';
			readonly value: Value | null;
			readonly reason: BrnDatePickerChangeReason;
			readonly cause: Cause;
	  }
	| {
			readonly type: 'propose-pick';
			readonly value: Value | null;
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle;
	  }
	| { readonly type: 'refuse-pick'; readonly settle: BrnFormControlSettle }
	| { readonly type: 'await-owner' }
	| { readonly type: 'open-popover'; readonly reason: BrnDatePickerOpenReason; readonly cause: Cause }
	| { readonly type: 'close-popover'; readonly cause: Cause }
	| { readonly type: 'close-after-pick'; readonly cause: Cause }
	| { readonly type: 'focus-input' }
	| { readonly type: 'prevent-default'; readonly cause: Cause };

export interface BrnDatePickerTextContext<Value> {
	readonly value: Value | null;
	readonly outOfRange: BrnDatePickerOutOfRange;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly openOnClick: boolean;
	readonly closeOnSelect: boolean;
	readonly parse: (text: string) => BrnDatePickerParsed<Value>;
	readonly inRange: (value: Value) => boolean;
	readonly displayText: (value: Value) => string;
	readonly editText: (value: Value) => string;
}

export interface BrnDatePickerTextStep<Value, Cause> {
	readonly state: BrnDatePickerTextState;
	readonly commands: readonly BrnDatePickerTextCommand<Value, Cause>[];
	readonly result: BrnDecision;
}

export const BRN_DATE_PICKER_TEXT_INITIAL: BrnDatePickerTextState = { kind: 'showing' };
