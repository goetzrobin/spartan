import type {
	BrnHighlightReason,
	BrnListAutoHighlight,
	BrnListHighlight,
	BrnModifierKey,
	BrnOpenHighlight,
	BrnPointerType,
	BrnTextDirection,
} from '@spartan-ng/brain/core';
import type {
	BrnFilterGroupKey,
	BrnFilterKeyPress,
	BrnFilterModality,
	BrnFilterPointerExit,
	BrnFilterResult,
} from '@spartan-ng/brain/filter-next';
import type { BrnFormControlChangeReason } from '@spartan-ng/brain/form-control-next';
import type {
	BrnPopoverChangeReason,
	BrnPopoverOwnerCloseReason,
	BrnPopoverOwnerOpenReason,
} from '@spartan-ng/brain/popover-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';

export type BrnComboboxChangeReason = BrnPopoverChangeReason | 'clear-press' | 'chip-remove-press';

export type BrnComboboxValueReason = Extract<
	BrnFormControlChangeReason,
	'item-press' | 'clear-press' | 'escape-key' | 'chip-remove-press' | 'input-clear' | 'none'
>;

export type BrnComboboxOpenReason = BrnPopoverOwnerOpenReason;
export type BrnComboboxCloseReason = BrnPopoverOwnerCloseReason;
export type BrnComboboxCaretTarget = 'start' | 'end';
export type BrnComboboxAutoHighlight = BrnListAutoHighlight;
export type BrnComboboxInputMode = 'mirrors-label' | 'seeded' | 'user-query' | 'hidden-in-popup';
export type BrnComboboxPickOutcome = 'close' | 'clear-query' | 'keep';
export type BrnComboboxInputPlacement = 'in-popup' | 'beside-trigger';
export type BrnComboboxFocusTarget = 'trigger' | 'input-or-trigger';
export type BrnComboboxLinkTarget = 'page' | 'hash';
export type BrnComboboxMount = 'on-demand' | 'forced';
export type BrnComboboxAutofill = { readonly kind: 'none' } | { readonly kind: 'awaiting'; readonly value: string };
export type BrnComboboxKey =
	'arrow-down' | 'arrow-up' | 'enter' | 'space' | 'escape' | 'home' | 'end' | 'backspace' | 'other';

export type BrnComboboxChipsAround = { readonly kind: 'outside' } | { readonly kind: 'inside'; readonly count: number };

export interface BrnComboboxChipKeyPress<Cause> {
	readonly index: number;
	readonly count: number;
	readonly key: string;
	readonly modifiers: readonly BrnModifierKey[];
	readonly direction: BrnTextDirection;
	readonly cause: Cause;
}

export interface BrnComboboxEntry<Key, Value> {
	readonly key: Key;
	readonly value: Value;
	readonly label: string;
	readonly disabled: boolean;
	readonly group: BrnFilterGroupKey | null;
}

export interface BrnComboboxContext<Key, Value> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly autoHighlight: BrnComboboxAutoHighlight;
	readonly highlightItemOnHover: boolean;
	readonly keepHighlight: boolean;
	readonly loopFocus: boolean;
	readonly openOnInputClick: boolean;
	readonly inputValueGiven: boolean;
	readonly inputValueSeeded: boolean;
	readonly limit: number | null;
	readonly normalizeQuery: (text: string) => string;
	readonly textEquals: (a: string, b: string) => boolean;
	readonly match: (entries: readonly BrnComboboxEntry<Key, Value>[], query: string) => BrnFilterResult<Key>;
	readonly isItemEqualToValue: (item: Value, value: Value) => boolean;
	readonly itemToStringLabel: (value: Value) => string;
	readonly itemToStringValue: (value: Value) => string;
}

export type BrnComboboxProposal =
	| { readonly reason: Exclude<BrnComboboxValueReason, 'item-press'> }
	| { readonly reason: 'item-press'; readonly outcome: BrnComboboxPickOutcome };

export type BrnComboboxPending<Value> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'proposed';
			readonly proposal: BrnComboboxProposal;
			readonly value: BrnSelectedValue<Value>;
	  }
	| {
			readonly kind: 'answered';
			readonly proposal: BrnComboboxProposal;
			readonly proposed: BrnSelectedValue<Value>;
			readonly written: BrnSelectedValue<Value>;
	  };

export interface BrnComboboxBase<Key, Value> {
	readonly entries: readonly BrnComboboxEntry<Key, Value>[];
	readonly value: BrnSelectedValue<Value>;
	readonly inputValue: string;
	readonly inputMode: BrnComboboxInputMode;
	readonly pending: BrnComboboxPending<Value>;
	readonly inputPlacement: BrnComboboxInputPlacement;
	readonly mount: BrnComboboxMount;
	readonly autofill: BrnComboboxAutofill;
}

export interface BrnComboboxClosedFields<Key, Value> extends BrnComboboxBase<Key, Value> {
	readonly opening: BrnOpenHighlight;
}

export type BrnComboboxOpening =
	{ readonly kind: 'awaiting-items'; readonly at: BrnOpenHighlight } | { readonly kind: 'settled' };

export const BRN_COMBOBOX_OPENING_SETTLED: BrnComboboxOpening = { kind: 'settled' };

export interface BrnComboboxOpenFields<Key, Value> extends BrnComboboxBase<Key, Value> {
	readonly highlight: BrnListHighlight<Key>;
	readonly modality: BrnFilterModality;
	readonly opening: BrnComboboxOpening;
}

export interface BrnComboboxClosingFields<Key, Value> extends BrnComboboxBase<Key, Value> {
	readonly highlight: BrnListHighlight<Key>;
	readonly closeQuery: string;
	readonly opening: BrnOpenHighlight;
}

export type BrnComboboxState<Key, Value> =
	| ({ readonly kind: 'closed' } & BrnComboboxClosedFields<Key, Value>)
	| ({ readonly kind: 'open' } & BrnComboboxOpenFields<Key, Value>)
	| ({ readonly kind: 'closing' } & BrnComboboxClosingFields<Key, Value>)
	| { readonly kind: 'destroyed' };

export type BrnComboboxLive<Key, Value> = Exclude<BrnComboboxState<Key, Value>, { readonly kind: 'destroyed' }>;
export type BrnComboboxOpen<Key, Value> = Extract<BrnComboboxState<Key, Value>, { readonly kind: 'open' }>;
export type BrnComboboxClosed<Key, Value> = Extract<BrnComboboxState<Key, Value>, { readonly kind: 'closed' }>;

export type BrnComboboxEvent<Key, Value, Cause> =
	| {
			readonly type: 'item-added';
			readonly entry: BrnComboboxEntry<Key, Value>;
			readonly follows: (other: Key) => boolean;
	  }
	| {
			readonly type: 'item-changed';
			readonly entry: BrnComboboxEntry<Key, Value>;
			readonly follows: (other: Key) => boolean;
	  }
	| { readonly type: 'item-removed'; readonly key: Key }
	| { readonly type: 'matching-changed' }
	| { readonly type: 'labels-changed'; readonly entries: readonly BrnComboboxEntry<Key, Value>[] }
	| { readonly type: 'value-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'mode-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'value-settled'; readonly taken: boolean }
	| {
			readonly type: 'input-value-changed';
			readonly value: string;
			readonly reason: BrnComboboxChangeReason;
			readonly typed: boolean;
	  }
	| { readonly type: 'input-value-input-changed'; readonly value: string }
	| {
			readonly type: 'input-edited';
			readonly value: string;
			readonly typed: boolean;
			readonly composing: boolean;
			readonly cause: Cause;
	  }
	| { readonly type: 'composition-ended'; readonly value: string; readonly cause: Cause }
	| {
			readonly type: 'key-pressed';
			readonly press: BrnFilterKeyPress;
			readonly direction: BrnTextDirection;
			readonly chips: BrnComboboxChipsAround;
			readonly cause: Cause;
	  }
	| { readonly type: 'chip-key-pressed'; readonly press: BrnComboboxChipKeyPress<Cause> }
	| { readonly type: 'input-registered'; readonly placement: BrnComboboxInputPlacement }
	| { readonly type: 'input-pressed'; readonly cause: Cause }
	| { readonly type: 'trigger-pressed'; readonly cause: Cause }
	| { readonly type: 'input-area-pressed'; readonly cause: Cause }
	| {
			readonly type: 'trigger-key-pressed';
			readonly key: string;
			readonly triggerDisabled: boolean;
			readonly cause: Cause;
	  }
	| { readonly type: 'trigger-approached'; readonly by: 'focus' | 'mousedown' }
	| {
			readonly type: 'item-hovered';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly moved: boolean;
	  }
	| { readonly type: 'items-left'; readonly pointerType: BrnPointerType; readonly to: BrnFilterPointerExit }
	| { readonly type: 'item-pressed'; readonly key: Key; readonly cause: Cause }
	| { readonly type: 'item-link-pressed'; readonly target: BrnComboboxLinkTarget }
	| { readonly type: 'list-enter-pressed' }
	| { readonly type: 'hidden-input-autofilled'; readonly value: string; readonly cause: Cause }
	| { readonly type: 'hidden-input-focused' }
	| { readonly type: 'clear-pressed'; readonly cause: Cause }
	| {
			readonly type: 'chip-remove-pressed';
			readonly index: number;
			readonly modality: BrnFilterModality;
			readonly disabled: boolean;
			readonly cause: Cause;
	  }
	| { readonly type: 'popup-opened'; readonly modality: BrnFilterModality }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'destroyed' };

export type BrnComboboxOutsideEvent = never;

export type BrnComboboxCommand<Key, Value, Cause> =
	| {
			readonly type: 'propose-value';
			readonly value: BrnSelectedValue<Value>;
			readonly reason: BrnComboboxValueReason;
			readonly cause: Cause | null;
	  }
	| {
			readonly type: 'propose-input-value';
			readonly value: string;
			readonly reason: BrnComboboxChangeReason;
			readonly typed: boolean;
			readonly cause: Cause | null;
	  }
	| {
			readonly type: 'report-highlight';
			readonly key: Key | null;
			readonly index: number;
			readonly reason: BrnHighlightReason;
	  }
	| { readonly type: 'scroll-into-view'; readonly key: Key }
	| { readonly type: 'click-item'; readonly key: Key }
	| { readonly type: 'move-caret'; readonly to: BrnComboboxCaretTarget }
	| { readonly type: 'focus-input' }
	| { readonly type: 'focus-chip'; readonly index: number }
	| { readonly type: 'rename-triggers' }
	| { readonly type: 'keep-mounted'; readonly keep: boolean }
	| { readonly type: 'forward-focus'; readonly to: BrnComboboxFocusTarget };

export type BrnComboboxRequest =
	| { readonly kind: 'none' }
	| { readonly kind: 'open'; readonly reason: BrnComboboxOpenReason }
	| { readonly kind: 'close'; readonly reason: BrnComboboxCloseReason }
	| { readonly kind: 'close-on-item-press' }
	| { readonly kind: 'press-highlighted' };

export const BRN_COMBOBOX_NO_REQUEST: BrnComboboxRequest = { kind: 'none' };
export const BRN_COMBOBOX_PRESS_HIGHLIGHTED: BrnComboboxRequest = { kind: 'press-highlighted' };

export interface BrnComboboxResult {
	readonly preventDefault: boolean;
	readonly stopPropagation: boolean;
	readonly request: BrnComboboxRequest;
}

export interface BrnComboboxStep<Key, Value, Cause> {
	readonly state: BrnComboboxState<Key, Value>;
	readonly commands: readonly BrnComboboxCommand<Key, Value, Cause>[];
	readonly result: BrnComboboxResult;
}

export const BRN_COMBOBOX_PASSED: BrnComboboxResult = {
	preventDefault: false,
	stopPropagation: false,
	request: BRN_COMBOBOX_NO_REQUEST,
};
export const BRN_COMBOBOX_HANDLED: BrnComboboxResult = { ...BRN_COMBOBOX_PASSED, preventDefault: true };
export const BRN_COMBOBOX_CONSUMED: BrnComboboxResult = { ...BRN_COMBOBOX_HANDLED, stopPropagation: true };
export const BRN_COMBOBOX_STOPPED: BrnComboboxResult = { ...BRN_COMBOBOX_PASSED, stopPropagation: true };

export function brnComboboxRequesting<Key, Value, Cause>(
	step: BrnComboboxStep<Key, Value, Cause>,
	request: BrnComboboxRequest,
): BrnComboboxStep<Key, Value, Cause> {
	return request.kind === 'none' ? step : { ...step, result: { ...step.result, request } };
}

export function brnComboboxUnchanged<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	return { state, commands: [], result: BRN_COMBOBOX_PASSED };
}

export function brnComboboxStepped<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value>,
	commands: readonly BrnComboboxCommand<Key, Value, Cause>[] = [],
	result: BrnComboboxResult = BRN_COMBOBOX_PASSED,
): BrnComboboxStep<Key, Value, Cause> {
	return { state, commands, result };
}
