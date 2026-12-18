import type {
	BrnHighlightReason,
	BrnMs,
	BrnPointerType,
	BrnPx,
	BrnTypeaheadState,
	BrnTypeaheadStep,
} from '@spartan-ng/brain/core';

export type BrnSelectValue<Value> =
	| { readonly kind: 'single'; readonly value: Value | null }
	| { readonly kind: 'multiple'; readonly values: readonly Value[] };

export type BrnSelectChangeCause = 'item-press' | 'none';
export type BrnSelectCloseReason = 'item-press' | 'cancel-open' | 'window-resize' | 'none';
export type BrnSelectCloseCause = 'focus-out' | 'outside-press' | 'other';
export type BrnSelectOpenMethod = BrnPointerType | 'keyboard';
export type BrnSelectReleaseTarget = 'trigger' | 'popup' | 'elsewhere';
export type BrnSelectScrollDirection = 'up' | 'down';
export type BrnSelectAlignment = 'item' | 'trigger';
export type BrnSelectTimer = 'selection-guard' | 'scroll-tick';
export type BrnSelectOpeningPress = 'held' | 'released';

export interface BrnSelectEntry<Key, Value> {
	readonly key: Key;
	readonly value: Value;
	readonly label: string | null;
	readonly disabled: boolean;
}

export type BrnSelectClick =
	| { readonly kind: 'pointer'; readonly pointerType: BrnPointerType }
	| { readonly kind: 'virtual'; readonly pointerData: boolean; readonly highlighted: boolean }
	| { readonly kind: 'key'; readonly key: string; readonly at: number };

export interface BrnSelectGuard {
	readonly selected: boolean;
	readonly unselected: boolean;
}

export interface BrnSelectArrows {
	readonly up: boolean;
	readonly down: boolean;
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
	readonly arrowHeight: BrnPx;
	readonly items: readonly BrnSelectItemSpan[];
}

export interface BrnSelectTypeahead {
	readonly step: (
		previous: BrnTypeaheadState | null,
		key: string,
		at: number,
		labels: readonly (string | null)[],
		active: number,
	) => BrnTypeaheadStep;
	readonly typing: (session: BrnTypeaheadState, at: number) => boolean;
}

export interface BrnSelectContext<Value> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly filterable: boolean;
	readonly highlightItemOnHover: boolean;
	readonly alignItemWithTrigger: boolean;
	readonly isItemEqualToValue: (item: Value, value: Value) => boolean;
	readonly itemToStringValue: (value: Value) => string;
	readonly itemToStringLabel: (value: Value) => string;
	readonly typeahead: BrnSelectTypeahead;
	readonly selectionGuardMs: BrnMs;
	readonly scrollTickMs: BrnMs;
	readonly dragThresholdPx: BrnPx;
	readonly scrollEdgeTolerancePx: BrnPx;
}

export interface BrnSelectBase<Key, Value> {
	readonly entries: readonly BrnSelectEntry<Key, Value>[];
	readonly value: BrnSelectValue<Value>;
	readonly initial: BrnSelectValue<Value>;
	readonly anchor: Key | null;
	readonly typeahead: BrnTypeaheadState | null;
	readonly itemsWanted: boolean;
}

export interface BrnSelectOpenFields<Key, Value> extends BrnSelectBase<Key, Value> {
	readonly method: BrnSelectOpenMethod | null;
	readonly press: BrnSelectOpeningPress;
	readonly guard: BrnSelectGuard;
	readonly dragPx: BrnPx;
	readonly pressed: Key | null;
	readonly alignment: BrnSelectAlignment;
	readonly arrows: BrnSelectArrows;
	readonly autoScroll: BrnSelectScrollDirection | null;
}

export interface BrnSelectClosingFields<Key, Value> extends BrnSelectBase<Key, Value> {
	readonly method: BrnSelectOpenMethod | null;
	readonly arrows: BrnSelectArrows;
}

export type BrnSelectState<Key, Value> =
	| ({ readonly kind: 'closed' } & BrnSelectBase<Key, Value>)
	| ({ readonly kind: 'open' } & BrnSelectOpenFields<Key, Value>)
	| ({ readonly kind: 'closing' } & BrnSelectClosingFields<Key, Value>)
	| { readonly kind: 'destroyed' };

export type BrnSelectOpen<Key, Value> = Extract<BrnSelectState<Key, Value>, { readonly kind: 'open' }>;
export type BrnSelectLive<Key, Value> = Exclude<BrnSelectState<Key, Value>, { readonly kind: 'destroyed' }>;

export type BrnSelectEvent<Key, Value> =
	| { readonly type: 'items-changed'; readonly entries: readonly BrnSelectEntry<Key, Value>[] }
	| { readonly type: 'value-changed'; readonly value: BrnSelectValue<Value> }
	| { readonly type: 'inputs-changed' }
	| { readonly type: 'popup-opened'; readonly method: BrnSelectOpenMethod | null; readonly pressed: boolean }
	| { readonly type: 'popup-closed'; readonly cause: BrnSelectCloseCause }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'selection-guard-elapsed' }
	| { readonly type: 'press-released'; readonly over: BrnSelectReleaseTarget }
	| { readonly type: 'trigger-focused' }
	| { readonly type: 'focus-left' }
	| { readonly type: 'typed'; readonly key: string; readonly at: number; readonly highlighted: Key | null }
	| { readonly type: 'item-pointer-down'; readonly key: Key }
	| { readonly type: 'item-dragged'; readonly dy: BrnPx }
	| { readonly type: 'item-released'; readonly key: Key; readonly pointerType: BrnPointerType }
	| { readonly type: 'item-clicked'; readonly key: Key; readonly click: BrnSelectClick }
	| { readonly type: 'list-scrolled'; readonly metrics: BrnSelectScrollMetrics }
	| { readonly type: 'arrow-hovered'; readonly direction: BrnSelectScrollDirection; readonly moved: boolean }
	| { readonly type: 'arrow-left' }
	| { readonly type: 'scroll-tick-elapsed'; readonly measure: BrnSelectScrollMeasure }
	| { readonly type: 'popup-aligned'; readonly highlighted: boolean }
	| { readonly type: 'alignment-refused' }
	| { readonly type: 'window-resized' }
	| { readonly type: 'autofilled'; readonly text: string }
	| { readonly type: 'hidden-input-focused' }
	| { readonly type: 'destroyed' };

export type BrnSelectOutsideEvent = never;

export type BrnSelectCommand<Key, Value> =
	| {
			readonly type: 'propose-change';
			readonly value: BrnSelectValue<Value>;
			readonly cause: BrnSelectChangeCause;
			readonly toggled: Key | null;
	  }
	| { readonly type: 'request-close'; readonly reason: BrnSelectCloseReason }
	| { readonly type: 'start-timer'; readonly timer: BrnSelectTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnSelectTimer }
	| { readonly type: 'highlight-item'; readonly key: Key | null; readonly reason: BrnHighlightReason }
	| { readonly type: 'focus-item'; readonly key: Key }
	| { readonly type: 'focus-trigger' }
	| { readonly type: 'scroll-list'; readonly top: BrnPx }
	| { readonly type: 'mark-touched' };

export interface BrnSelectResult {
	readonly handled: boolean;
}

export interface BrnSelectStep<Key, Value> {
	readonly state: BrnSelectState<Key, Value>;
	readonly commands: readonly BrnSelectCommand<Key, Value>[];
	readonly result: BrnSelectResult;
}

export const BRN_SELECT_NOT_HANDLED: BrnSelectResult = { handled: false };
export const BRN_SELECT_HANDLED: BrnSelectResult = { handled: true };

export function brnInitialSelectState<Key, Value>(value: BrnSelectValue<Value>): BrnSelectState<Key, Value> {
	return { kind: 'closed', entries: [], value, initial: value, anchor: null, typeahead: null, itemsWanted: false };
}

export function brnSelectUnchanged<Key, Value>(state: BrnSelectState<Key, Value>): BrnSelectStep<Key, Value> {
	return { state, commands: [], result: BRN_SELECT_NOT_HANDLED };
}
