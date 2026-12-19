import type {
	BrnDecision,
	BrnHighlightReason,
	BrnListHighlight,
	BrnModifierKey,
	BrnMs,
	BrnOpenHighlight,
	BrnPointerType,
	BrnPressInput,
	BrnPx,
	BrnTypeaheadState,
} from '@spartan-ng/brain/core';
import { BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality, BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import type { BrnSelectActivation } from './brn-select-activation';
import type { BrnSelectListPart, BrnSelectListRef, BrnSelectListSource } from './brn-select-list-part';

export type BrnSelectedValue<Value> =
	| { readonly kind: 'single'; readonly value: Value | null }
	| { readonly kind: 'multiple'; readonly values: readonly Value[] };

export type BrnSelectChangeReason = 'item-press' | 'none';
export type BrnSelectItemsMounted = 'on-focus' | 'on-open' | 'always';
export type BrnSelectScrollDirection = 'up' | 'down';
export type BrnSelectTimer = 'selection-guard' | 'scroll-tick';
export type BrnSelectRequest = 'none' | 'open' | 'close' | 'tab-forward' | 'tab-backward';

export type BrnSelectKeyTarget<Key> =
	{ readonly kind: 'trigger' } | { readonly kind: 'popup' } | { readonly kind: 'item'; readonly key: Key };

export interface BrnSelectKeyPress<Key> {
	readonly on: BrnSelectKeyTarget<Key>;
	readonly key: string;
	readonly modifiers: readonly BrnModifierKey[];
	readonly at: number;
}

export interface BrnSelectEntry<Key, Value> {
	readonly key: Key;
	readonly value: Value;
	readonly label: string | null;
	readonly disabled: boolean;
}

export type BrnSelectClick =
	| { readonly kind: 'pointer'; readonly pointerType: BrnPointerType }
	| { readonly kind: 'virtual'; readonly pointerData: boolean };

export interface BrnSelectGuard {
	readonly selected: boolean;
	readonly unselected: boolean;
}

export interface BrnSelectArrows {
	readonly up: boolean;
	readonly down: boolean;
}

export interface BrnSelectAutoScroll {
	readonly direction: BrnSelectScrollDirection;
	readonly arrowHeight: BrnPx;
}

export interface BrnSelectScrollMetrics {
	readonly scrollTop: BrnPx;
	readonly maxScrollTop: BrnPx;
}

export interface BrnSelectItemSpan {
	readonly top: BrnPx;
	readonly height: BrnPx;
}

export interface BrnSelectScrollMeasure extends BrnSelectScrollMetrics {
	readonly clientHeight: BrnPx;
	readonly items: readonly BrnSelectItemSpan[];
}

export interface BrnSelectIndicatorRef {
	readonly displayChanged: (shown: boolean) => void;
}

export interface BrnSelectIndicatorSlot<Key> {
	readonly key: Key;
	readonly indicator: BrnSelectIndicatorRef;
}

export interface BrnSelectIndicatorNotice<Key> extends BrnSelectIndicatorSlot<Key> {
	readonly shown: boolean;
}

export interface BrnSelectContext<Value> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly filterable: boolean;
	readonly highlightItemOnHover: boolean;
	readonly alignItemWithTrigger: boolean;
	readonly itemsMounted: BrnSelectItemsMounted;
	readonly popupMounted: boolean;
	readonly openInput: BrnPressInput | null;
	readonly isItemEqualToValue: (item: Value, value: Value) => boolean;
	readonly itemToStringValue: (value: Value) => string;
	readonly itemToStringLabel: (value: Value) => string;
	readonly typeaheadResetMs: BrnMs;
	readonly selectionGuardMs: BrnMs;
	readonly scrollTickMs: BrnMs;
	readonly dragThresholdPx: BrnPx;
	readonly scrollEdgeTolerancePx: BrnPx;
}

export interface BrnSelectBase<Key, Value> {
	readonly entries: readonly BrnSelectEntry<Key, Value>[];
	readonly list: BrnSelectListPart;
	readonly indicators: readonly BrnSelectIndicatorSlot<Key>[];
	readonly value: BrnSelectedValue<Value>;
	readonly initial: Value | null;
	readonly typeahead: BrnTypeaheadState;
	readonly opening: BrnOpenHighlight;
}

export type BrnSelectItemsPhase =
	| { readonly kind: 'unwanted' }
	| { readonly kind: 'mounting'; readonly autofill: string }
	| { readonly kind: 'wanted' };

export interface BrnSelectClosedFields<Key, Value> extends BrnSelectBase<Key, Value> {
	readonly items: BrnSelectItemsPhase;
}

export interface BrnSelectOpenFields<Key, Value> extends BrnSelectBase<Key, Value> {
	readonly heldAnchor: Key | null;
	readonly modality: BrnFilterModality;
	readonly anchored: boolean;
	readonly highlight: BrnListHighlight<Key>;
	readonly activation: BrnSelectActivation<Key>;
	readonly guard: BrnSelectGuard;
	readonly dragPx: BrnPx;
	readonly pressed: Key | null;
	readonly itemPointer: BrnPointerType;
	readonly alignmentRefused: boolean;
	readonly arrows: BrnSelectArrows;
	readonly autoScroll: BrnSelectAutoScroll | null;
}

export interface BrnSelectClosingFields<Key, Value> extends BrnSelectBase<Key, Value> {
	readonly arrows: BrnSelectArrows;
}

export type BrnSelectState<Key, Value> =
	| ({ readonly kind: 'closed' } & BrnSelectClosedFields<Key, Value>)
	| ({ readonly kind: 'open' } & BrnSelectOpenFields<Key, Value>)
	| ({ readonly kind: 'closing' } & BrnSelectClosingFields<Key, Value>)
	| { readonly kind: 'destroyed' };

export type BrnSelectClosed<Key, Value> = Extract<BrnSelectState<Key, Value>, { readonly kind: 'closed' }>;
export type BrnSelectOpen<Key, Value> = Extract<BrnSelectState<Key, Value>, { readonly kind: 'open' }>;
export type BrnSelectLive<Key, Value> = Exclude<BrnSelectState<Key, Value>, { readonly kind: 'destroyed' }>;

export type BrnSelectEvent<Key, Value, Cause> =
	| {
			readonly type: 'item-added';
			readonly entry: BrnSelectEntry<Key, Value>;
			readonly follows: (other: Key) => boolean;
	  }
	| {
			readonly type: 'item-changed';
			readonly entry: BrnSelectEntry<Key, Value>;
			readonly follows: (other: Key) => boolean;
	  }
	| { readonly type: 'item-removed'; readonly key: Key }
	| { readonly type: 'indicator-added'; readonly key: Key; readonly indicator: BrnSelectIndicatorRef }
	| { readonly type: 'indicator-removed'; readonly indicator: BrnSelectIndicatorRef }
	| { readonly type: 'item-equality-input' }
	| { readonly type: 'value-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'mode-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'opening'; readonly highlight: BrnOpenHighlight }
	| { readonly type: 'popup-opened' }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'selection-guard-elapsed' }
	| { readonly type: 'trigger-focused' }
	| { readonly type: 'focus-left' }
	| { readonly type: 'key-pressed'; readonly press: BrnSelectKeyPress<Key>; readonly cause: Cause }
	| { readonly type: 'key-released'; readonly key: string }
	| { readonly type: 'echo-ended' }
	| {
			readonly type: 'item-hovered';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly moved: boolean;
	  }
	| { readonly type: 'items-left'; readonly pointerType: BrnPointerType; readonly to: BrnFilterPointerExit }
	| { readonly type: 'item-focused'; readonly key: Key }
	| { readonly type: 'item-entered'; readonly key: Key; readonly pointerType: BrnPointerType }
	| { readonly type: 'item-pointer-down'; readonly key: Key; readonly pointerType: BrnPointerType }
	| { readonly type: 'item-dragged'; readonly dy: BrnPx }
	| { readonly type: 'item-released'; readonly key: Key; readonly cause: Cause }
	| { readonly type: 'item-clicked'; readonly key: Key; readonly click: BrnSelectClick; readonly cause: Cause }
	| { readonly type: 'list-added'; readonly ref: BrnSelectListRef; readonly id: string }
	| { readonly type: 'list-renamed'; readonly ref: BrnSelectListRef; readonly id: string }
	| { readonly type: 'list-removed'; readonly ref: BrnSelectListRef }
	| { readonly type: 'list-measured'; readonly source: BrnSelectListSource; readonly metrics: BrnSelectScrollMetrics }
	| {
			readonly type: 'arrow-hovered';
			readonly direction: BrnSelectScrollDirection;
			readonly moved: boolean;
			readonly arrowHeight: BrnPx;
	  }
	| { readonly type: 'arrow-left' }
	| { readonly type: 'scroll-tick-elapsed'; readonly measure: BrnSelectScrollMeasure | null }
	| { readonly type: 'popup-aligned' }
	| { readonly type: 'alignment-refused' }
	| { readonly type: 'autofilled'; readonly text: string; readonly cause: Cause }
	| { readonly type: 'popup-mounted' }
	| { readonly type: 'items-mounted-input' }
	| { readonly type: 'hidden-input-focused' }
	| { readonly type: 'destroyed' };

export type BrnSelectOutsideEvent = never;

export type BrnSelectCommand<Key, Value, Cause> =
	| {
			readonly type: 'propose-change';
			readonly value: BrnSelectedValue<Value>;
			readonly reason: BrnSelectChangeReason;
			readonly cause: Cause | null;
			readonly toggled: Key | null;
	  }
	| { readonly type: 'start-timer'; readonly timer: BrnSelectTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnSelectTimer }
	| {
			readonly type: 'report-highlight';
			readonly key: Key | null;
			readonly index: number;
			readonly reason: BrnHighlightReason;
	  }
	| { readonly type: 'scroll-into-view'; readonly key: Key }
	| { readonly type: 'click-item'; readonly key: Key }
	| { readonly type: 'focus-item'; readonly key: Key; readonly preventScroll: boolean }
	| { readonly type: 'focus-popup' }
	| { readonly type: 'focus-trigger' }
	| { readonly type: 'scroll-list'; readonly top: BrnPx }
	| { readonly type: 'measure-list'; readonly source: BrnSelectListSource }
	| { readonly type: 'report-second-list'; readonly held: BrnSelectListRef; readonly rejected: BrnSelectListRef }
	| { readonly type: 'keep-items-mounted'; readonly keep: boolean }
	| { readonly type: 'notify-selection'; readonly notices: readonly BrnSelectIndicatorNotice<Key>[] };

export interface BrnSelectResult {
	readonly handled: boolean;
	readonly stops: boolean;
	readonly request: BrnSelectRequest;
	readonly decision: BrnDecision;
}

export interface BrnSelectStep<Key, Value, Cause> {
	readonly state: BrnSelectState<Key, Value>;
	readonly commands: readonly BrnSelectCommand<Key, Value, Cause>[];
	readonly result: BrnSelectResult;
}

export function brnInitialSelectState<Key, Value>(value: BrnSelectedValue<Value>): BrnSelectState<Key, Value> {
	const initial = value.kind === 'single' ? value.value : null;
	return {
		kind: 'closed',
		entries: [],
		list: { kind: 'none' },
		indicators: [],
		value,
		initial,
		typeahead: BRN_TYPEAHEAD_IDLE,
		items: { kind: 'unwanted' },
		opening: 'none',
	};
}

export const BRN_SELECT_IGNORED: BrnSelectResult = {
	handled: false,
	stops: false,
	request: 'none',
	decision: 'ignored',
};

export function brnSelectIgnored<Key, Value, Cause>(
	state: BrnSelectState<Key, Value>,
): BrnSelectStep<Key, Value, Cause> {
	return { state, commands: [], result: BRN_SELECT_IGNORED };
}

export function brnSelectStepped<Key, Value, Cause>(
	state: BrnSelectState<Key, Value>,
	commands: readonly BrnSelectCommand<Key, Value, Cause>[] = [],
	handled = false,
	request: BrnSelectRequest = 'none',
	stops = false,
): BrnSelectStep<Key, Value, Cause> {
	return { state, commands, result: { handled, stops, request, decision: 'accepted' } };
}
