import type {
	BrnComboboxCaretTarget,
	BrnComboboxEntry,
	BrnComboboxFocusTarget,
	BrnComboboxInputPlacement,
	BrnComboboxLinkTarget,
	BrnComboboxPressRequest,
	BrnComboboxPressResult,
	BrnComboboxRequest,
	BrnComboboxResult,
} from '@spartan-ng/brain/combobox-next';
import type {
	BrnHighlightReason,
	BrnListAutoHighlight,
	BrnListHighlightCommand,
	BrnOpenHighlight,
	BrnPointerType,
	BrnPressInput,
} from '@spartan-ng/brain/core';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality, BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import type { BrnFormControlChangeReason } from '@spartan-ng/brain/form-control-next';
import type {
	BrnAutocompleteBlurredTo,
	BrnAutocompleteFocus,
	BrnAutocompleteInlineFocus,
} from './brn-autocomplete-focus-state';

export type BrnAutocompleteMode = 'list' | 'both' | 'inline' | 'none';

export type BrnAutocompleteValueReason = Extract<
	BrnFormControlChangeReason,
	'input-change' | 'input-clear' | 'item-press' | 'clear-press' | 'escape-key' | 'none'
>;

export type BrnAutocompleteEntry<Key, Value> = BrnComboboxEntry<Key, Value>;
export type BrnAutocompleteRequest = BrnComboboxRequest;
export type BrnAutocompleteResult = BrnComboboxResult;
export type BrnAutocompletePressRequest<Key, Cause> = BrnComboboxPressRequest<Key, Cause>;
export type BrnAutocompletePressResult<Key, Cause> = BrnComboboxPressResult<Key, Cause>;

export interface BrnAutocompleteContext<Key, Value> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly mode: BrnAutocompleteMode;
	readonly autoHighlight: BrnListAutoHighlight;
	readonly highlightItemOnHover: boolean;
	readonly keepHighlight: boolean;
	readonly loopFocus: boolean;
	readonly skipDisabledItems: boolean;
	readonly jumpKeys: boolean;
	readonly openOnInputClick: boolean;
	readonly submitOnItemClick: boolean;
	readonly normalizeQuery: (text: string) => string;
	readonly rendered: (
		entries: readonly BrnAutocompleteEntry<Key, Value>[],
		query: string,
	) => readonly BrnAutocompleteEntry<Key, Value>[];
}

export type BrnAutocompleteSubmit =
	| { readonly kind: 'idle' }
	| { readonly kind: 'awaiting-value'; readonly value: string }
	| { readonly kind: 'awaiting-render'; readonly value: string };

export const BRN_AUTOCOMPLETE_NO_SUBMIT: BrnAutocompleteSubmit = { kind: 'idle' };

export type BrnAutocompletePick<Key, Cause> =
	{ readonly kind: 'none' } | { readonly kind: 'clicking'; readonly key: Key; readonly cause: Cause };

export type BrnAutocompleteReindex =
	| { readonly kind: 'settled' }
	| { readonly kind: 'reordering'; readonly reported: number }
	| { readonly kind: 'requeried'; readonly reported: number };

export const BRN_AUTOCOMPLETE_REINDEX_SETTLED: BrnAutocompleteReindex = { kind: 'settled' };

export type BrnAutocompleteHighlightOrigin = 'auto' | 'user';

export type BrnAutocompleteHighlight<Key> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'item';
			readonly key: Key;
			readonly index: number;
			readonly reason: BrnHighlightReason;
			readonly origin: BrnAutocompleteHighlightOrigin;
	  };

export const BRN_AUTOCOMPLETE_NOT_CLICKING: { readonly kind: 'none' } = { kind: 'none' };

export type BrnAutocompleteTyping = 'idle' | 'typed' | 'queried';

export interface BrnAutocompleteBase<Key, Value> {
	readonly entries: readonly BrnAutocompleteEntry<Key, Value>[];
	readonly value: string;
	readonly completion: string;
	readonly typing: BrnAutocompleteTyping;
	readonly submit: BrnAutocompleteSubmit;
	readonly inputPlacement: BrnComboboxInputPlacement;
}

export type BrnAutocompleteOpening =
	{ readonly kind: 'awaiting-items'; readonly at: BrnOpenHighlight } | { readonly kind: 'settled' };

export const BRN_AUTOCOMPLETE_OPENING_SETTLED: BrnAutocompleteOpening = { kind: 'settled' };

export type BrnAutocompleteInlinePopup =
	{ readonly kind: 'closed' } | { readonly kind: 'open'; readonly modality: BrnFilterModality };

export type BrnAutocompleteState<Key, Value, Cause> =
	| ({
			readonly kind: 'closed';
			readonly focus: BrnAutocompleteFocus;
			readonly opening: BrnOpenHighlight;
	  } & BrnAutocompleteBase<Key, Value>)
	| ({
			readonly kind: 'open';
			readonly focus: BrnAutocompleteFocus;
			readonly highlight: BrnAutocompleteHighlight<Key>;
			readonly modality: BrnFilterModality;
			readonly opening: BrnAutocompleteOpening;
			readonly pick: BrnAutocompletePick<Key, Cause>;
			readonly reindex: BrnAutocompleteReindex;
	  } & BrnAutocompleteBase<Key, Value>)
	| ({
			readonly kind: 'closing';
			readonly focus: BrnAutocompleteFocus;
			readonly highlight: BrnAutocompleteHighlight<Key>;
	  } & BrnAutocompleteBase<Key, Value>)
	| ({
			readonly kind: 'inline';
			readonly popup: BrnAutocompleteInlinePopup;
			readonly highlight: BrnAutocompleteHighlight<Key>;
			readonly focus: BrnAutocompleteInlineFocus<Key>;
			readonly modality: BrnFilterModality;
			readonly pick: BrnAutocompletePick<Key, Cause>;
			readonly reindex: BrnAutocompleteReindex;
	  } & BrnAutocompleteBase<Key, Value>)
	| { readonly kind: 'destroyed' };

export type BrnAutocompleteValueOwner = 'hidden-input' | 'visible-input';

export type BrnAutocompleteLive<Key, Value, Cause> = Exclude<
	BrnAutocompleteState<Key, Value, Cause>,
	{ readonly kind: 'destroyed' | 'inline' }
>;
export type BrnAutocompleteInline<Key, Value, Cause> = Extract<
	BrnAutocompleteState<Key, Value, Cause>,
	{ readonly kind: 'inline' }
>;
export type BrnAutocompleteOpen<Key, Value, Cause> = Extract<
	BrnAutocompleteState<Key, Value, Cause>,
	{ readonly kind: 'open' }
>;
export type BrnAutocompleteClosed<Key, Value, Cause> = Extract<
	BrnAutocompleteState<Key, Value, Cause>,
	{ readonly kind: 'closed' }
>;

export type BrnAutocompleteEvent<Key, Value, Cause> =
	| {
			readonly type: 'item-added';
			readonly entry: BrnAutocompleteEntry<Key, Value>;
			readonly follows: (other: Key) => boolean;
	  }
	| {
			readonly type: 'item-changed';
			readonly entry: BrnAutocompleteEntry<Key, Value>;
			readonly follows: (other: Key) => boolean;
	  }
	| { readonly type: 'item-removed'; readonly key: Key }
	| { readonly type: 'items-ordered'; readonly order: readonly Key[] }
	| { readonly type: 'matching-changed' }
	| { readonly type: 'mode-changed' }
	| { readonly type: 'read-only-changed' }
	| { readonly type: 'value-changed'; readonly value: string }
	| { readonly type: 'value-taken'; readonly value: string }
	| { readonly type: 'value-refused' }
	| {
			readonly type: 'input-edited';
			readonly value: string;
			readonly typed: boolean;
			readonly composing: boolean;
			readonly cause: Cause;
	  }
	| { readonly type: 'composition-ended'; readonly value: string; readonly cause: Cause }
	| { readonly type: 'key-pressed'; readonly press: BrnFilterKeyPress; readonly cause: Cause }
	| { readonly type: 'input-registered'; readonly placement: BrnComboboxInputPlacement }
	| { readonly type: 'inline-changed'; readonly inline: boolean }
	| { readonly type: 'input-focused' }
	| { readonly type: 'input-blurred'; readonly to: BrnAutocompleteBlurredTo }
	| { readonly type: 'input-removed' }
	| { readonly type: 'disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'hidden-input-autofilled'; readonly value: string; readonly cause: Cause }
	| { readonly type: 'hidden-input-focused' }
	| { readonly type: 'submit-rendered' }
	| { readonly type: 'input-pressed' }
	| { readonly type: 'input-area-pressed' }
	| { readonly type: 'trigger-pressed'; readonly input: BrnPressInput }
	| { readonly type: 'popup-focused'; readonly openInput: BrnPressInput | null }
	| {
			readonly type: 'item-hovered';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly moved: boolean;
			readonly cause: Cause;
	  }
	| {
			readonly type: 'items-left';
			readonly pointerType: BrnPointerType;
			readonly to: BrnFilterPointerExit;
			readonly cause: Cause;
	  }
	| { readonly type: 'item-pressed'; readonly key: Key; readonly cause: Cause }
	| {
			readonly type: 'item-link-pressed';
			readonly target: BrnComboboxLinkTarget;
			readonly key: Key;
			readonly cause: Cause;
	  }
	| { readonly type: 'list-enter-pressed'; readonly cause: Cause }
	| { readonly type: 'clear-pressed'; readonly cause: Cause }
	| { readonly type: 'popup-opened'; readonly modality: BrnFilterModality }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'destroyed' };

export type BrnAutocompleteOutsideEvent = never;

export type BrnAutocompleteCommand<Key, Cause> =
	| BrnListHighlightCommand<Key>
	| {
			readonly type: 'report-pointer-highlight';
			readonly key: Key | null;
			readonly index: number;
			readonly reason: BrnHighlightReason;
			readonly cause: Cause;
	  }
	| {
			readonly type: 'propose-value';
			readonly value: string;
			readonly reason: BrnAutocompleteValueReason;
			readonly cause: Cause | null;
	  }
	| { readonly type: 'move-caret'; readonly to: BrnComboboxCaretTarget }
	| { readonly type: 'focus-input' }
	| { readonly type: 'forward-focus'; readonly to: BrnComboboxFocusTarget }
	| { readonly type: 'reset-scroll' }
	| { readonly type: 'request-submit'; readonly value: string; readonly through: BrnAutocompleteValueOwner }
	| { readonly type: 'await-list-render' }
	| { readonly type: 'await-submit-render' };

export const BRN_AUTOCOMPLETE_AWAIT_RENDER: { readonly type: 'await-list-render' } = { type: 'await-list-render' };

export const BRN_AUTOCOMPLETE_NO_REQUEST: BrnAutocompleteRequest = { kind: 'none' };

export interface BrnAutocompleteStep<Key, Value, Cause> {
	readonly state: BrnAutocompleteState<Key, Value, Cause>;
	readonly commands: readonly BrnAutocompleteCommand<Key, Cause>[];
	readonly result: BrnAutocompletePressResult<Key, Cause>;
}

export const BRN_AUTOCOMPLETE_PASSED: BrnAutocompleteResult = {
	preventDefault: false,
	stopPropagation: false,
	request: BRN_AUTOCOMPLETE_NO_REQUEST,
};
export const BRN_AUTOCOMPLETE_HANDLED: BrnAutocompleteResult = { ...BRN_AUTOCOMPLETE_PASSED, preventDefault: true };
export const BRN_AUTOCOMPLETE_CONSUMED: BrnAutocompleteResult = { ...BRN_AUTOCOMPLETE_HANDLED, stopPropagation: true };
export const BRN_AUTOCOMPLETE_STOPPED: BrnAutocompleteResult = { ...BRN_AUTOCOMPLETE_PASSED, stopPropagation: true };

export function brnAutocompleteRequesting<Key, Value, Cause>(
	step: BrnAutocompleteStep<Key, Value, Cause>,
	request: BrnAutocompletePressRequest<Key, Cause>,
): BrnAutocompleteStep<Key, Value, Cause> {
	return request.kind === 'none' ? step : { ...step, result: { ...step.result, request } };
}

export function brnAutocompleteStepped<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
	commands: readonly BrnAutocompleteCommand<Key, Cause>[] = [],
	result: BrnAutocompletePressResult<Key, Cause> = BRN_AUTOCOMPLETE_PASSED,
): BrnAutocompleteStep<Key, Value, Cause> {
	return { state, commands, result };
}

export function brnAutocompleteBaseOf<Key, Value>(
	state: BrnAutocompleteBase<Key, Value>,
): BrnAutocompleteBase<Key, Value> {
	return {
		entries: state.entries,
		value: state.value,
		completion: state.completion,
		typing: state.typing,
		submit: state.submit,
		inputPlacement: state.inputPlacement,
	};
}
