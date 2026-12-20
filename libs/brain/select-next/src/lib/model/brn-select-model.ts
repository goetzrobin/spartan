import type {
	BrnDecision,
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
import type { BrnPressAction } from '@spartan-ng/brain/popover-next';
import type { BrnSelectActivation } from './brn-select-activation';
import type {
	BrnSelectAlignedScroll,
	BrnSelectAlignment,
	BrnSelectAlignmentMeasure,
	BrnSelectScrollAxis,
} from './brn-select-alignment';
import type { BrnSelectCommand } from './brn-select-command';
import type { BrnSelectListPart, BrnSelectListSource } from './brn-select-list-part';
import type { BrnSelectMeasuredPart, BrnSelectParts } from './brn-select-measured-part';
import type {
	BrnSelectArrows,
	BrnSelectAutoScroll,
	BrnSelectScrollDirection,
	BrnSelectScrollMeasure,
	BrnSelectScrollMetrics,
} from './brn-select-scroll-model';

export * from './brn-select-command';
export * from './brn-select-measured-part';
export * from './brn-select-scroll-model';

export type BrnSelectedValue<Value> =
	| { readonly kind: 'single'; readonly value: Value | null }
	| { readonly kind: 'multiple'; readonly values: readonly Value[] };

export type BrnSelectChangeReason = 'item-press' | 'none';
export type BrnSelectItemsMounted = 'on-focus' | 'on-open' | 'always';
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

export type BrnSelectReleaseGuard =
	{ readonly kind: 'guarded'; readonly dragPx: BrnPx } | { readonly kind: 'dragged' } | { readonly kind: 'unguarded' };

export type BrnSelectGesture<Key> =
	| { readonly kind: 'idle'; readonly pointerType: BrnPointerType; readonly guard: BrnSelectReleaseGuard }
	| {
			readonly kind: 'pressing';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly guard: BrnSelectReleaseGuard;
	  };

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
	readonly openAction: BrnPressAction | null;
	readonly isItemEqualToValue: (item: Value, value: Value) => boolean;
	readonly itemToStringValue: (value: Value) => string;
	readonly itemToStringLabel: (value: Value) => string;
	readonly typeaheadResetMs: BrnMs;
	readonly selectionGuardMs: BrnMs;
	readonly scrollTickMs: BrnMs;
	readonly dragThresholdPx: BrnPx;
	readonly scrollEdgeTolerancePx: BrnPx;
}

export interface BrnSelectBase<Key, Value, List> {
	readonly entries: readonly BrnSelectEntry<Key, Value>[];
	readonly list: BrnSelectListPart<List>;
	readonly indicators: readonly BrnSelectIndicatorSlot<Key>[];
	readonly parts: BrnSelectParts<Key>;
	readonly value: BrnSelectedValue<Value>;
	readonly initial: Value | null;
	readonly typeahead: BrnTypeaheadState;
	readonly opening: BrnOpenHighlight;
}

export type BrnSelectItemsPhase =
	| { readonly kind: 'unwanted' }
	| { readonly kind: 'mounting'; readonly autofill: string }
	| { readonly kind: 'wanted' };

export interface BrnSelectClosedFields<Key, Value, List> extends BrnSelectBase<Key, Value, List> {
	readonly items: BrnSelectItemsPhase;
}

export interface BrnSelectOpenFields<Key, Value, List> extends BrnSelectBase<Key, Value, List> {
	readonly heldAnchor: Key | null;
	readonly modality: BrnFilterModality;
	readonly anchored: boolean;
	readonly highlight: BrnListHighlight<Key>;
	readonly activation: BrnSelectActivation<Key>;
	readonly gesture: BrnSelectGesture<Key>;
	readonly alignment: BrnSelectAlignment;
	readonly arrows: BrnSelectArrows;
	readonly openedBy: BrnPressInput | null;
	readonly autoScroll: BrnSelectAutoScroll | null;
}

export interface BrnSelectClosingFields<Key, Value, List> extends BrnSelectBase<Key, Value, List> {
	readonly alignment: BrnSelectAlignment;
	readonly arrows: BrnSelectArrows;
	readonly openedBy: BrnPressInput | null;
}

export type BrnSelectState<Key, Value, List> =
	| ({ readonly kind: 'closed' } & BrnSelectClosedFields<Key, Value, List>)
	| ({ readonly kind: 'open' } & BrnSelectOpenFields<Key, Value, List>)
	| ({ readonly kind: 'closing' } & BrnSelectClosingFields<Key, Value, List>)
	| { readonly kind: 'destroyed' };

export type BrnSelectClosed<Key, Value, List> = Extract<BrnSelectState<Key, Value, List>, { readonly kind: 'closed' }>;
export type BrnSelectOpen<Key, Value, List> = Extract<BrnSelectState<Key, Value, List>, { readonly kind: 'open' }>;
export type BrnSelectLive<Key, Value, List> = Exclude<BrnSelectState<Key, Value, List>, { readonly kind: 'destroyed' }>;

export type BrnSelectEvent<Key, Value, List, Cause> =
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
	| { readonly type: 'value-part-added'; readonly part: BrnSelectMeasuredPart }
	| { readonly type: 'value-part-removed'; readonly part: BrnSelectMeasuredPart }
	| { readonly type: 'item-text-added'; readonly key: Key; readonly text: BrnSelectMeasuredPart }
	| { readonly type: 'item-text-removed'; readonly text: BrnSelectMeasuredPart }
	| { readonly type: 'item-equality-input' }
	| { readonly type: 'value-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'mode-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'popup-opened' }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'selection-guard-elapsed' }
	| { readonly type: 'trigger-focused' }
	| { readonly type: 'window-resized' }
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
	| { readonly type: 'list-added'; readonly ref: List; readonly id: string }
	| { readonly type: 'list-renamed'; readonly ref: List; readonly id: string }
	| { readonly type: 'list-removed'; readonly ref: List }
	| {
			readonly type: 'list-measured';
			readonly source: BrnSelectListSource<List>;
			readonly metrics: BrnSelectScrollMetrics;
	  }
	| {
			readonly type: 'arrow-hovered';
			readonly direction: BrnSelectScrollDirection;
			readonly moved: boolean;
			readonly arrowHeight: BrnPx;
	  }
	| { readonly type: 'arrow-left' }
	| { readonly type: 'scroll-tick-elapsed'; readonly measure: BrnSelectScrollMeasure | null }
	| { readonly type: 'popup-positioned' }
	| { readonly type: 'alignment-measured'; readonly measure: BrnSelectAlignmentMeasure }
	| {
			readonly type: 'alignment-sized';
			readonly maxScrollTop: BrnPx;
			readonly overflow: readonly BrnSelectScrollAxis[];
	  }
	| { readonly type: 'alignment-unmeasurable' }
	| {
			readonly type: 'aligned-scroll-measured';
			readonly source: BrnSelectListSource<List>;
			readonly scroll: BrnSelectAlignedScroll;
	  }
	| {
			readonly type: 'aligned-list-settled';
			readonly source: BrnSelectListSource<List>;
			readonly metrics: BrnSelectScrollMetrics;
	  }
	| { readonly type: 'autofilled'; readonly text: string; readonly cause: Cause }
	| { readonly type: 'popup-mounted' }
	| { readonly type: 'items-mounted-input' }
	| { readonly type: 'hidden-input-focused' }
	| { readonly type: 'destroyed' };

export type BrnSelectOutsideEvent = never;

export interface BrnSelectResult {
	readonly handled: boolean;
	readonly stops: boolean;
	readonly request: BrnSelectRequest;
	readonly decision: BrnDecision;
}

export interface BrnSelectStep<Key, Value, List, Cause> {
	readonly state: BrnSelectState<Key, Value, List>;
	readonly commands: readonly BrnSelectCommand<Key, Value, List, Cause>[];
	readonly result: BrnSelectResult;
}

export function brnInitialSelectState<Key, Value, List>(
	value: BrnSelectedValue<Value>,
): BrnSelectState<Key, Value, List> {
	const initial = value.kind === 'single' ? value.value : null;
	return {
		kind: 'closed',
		entries: [],
		list: { kind: 'none' },
		indicators: [],
		parts: { value: null, texts: [] },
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

export function brnSelectIgnored<Key, Value, List, Cause>(
	state: BrnSelectState<Key, Value, List>,
): BrnSelectStep<Key, Value, List, Cause> {
	return { state, commands: [], result: BRN_SELECT_IGNORED };
}

export function brnSelectStepped<Key, Value, List, Cause>(
	state: BrnSelectState<Key, Value, List>,
	commands: readonly BrnSelectCommand<Key, Value, List, Cause>[] = [],
	handled = false,
	request: BrnSelectRequest = 'none',
	stops = false,
): BrnSelectStep<Key, Value, List, Cause> {
	return { state, commands, result: { handled, stops, request, decision: 'accepted' } };
}
