import type {
	BrnDecision,
	BrnFilterMatching,
	BrnModifierKey,
	BrnMs,
	BrnPointerType,
	BrnPressInput,
	BrnPx,
} from '@spartan-ng/brain/core';
import { BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import type { BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import type { BrnFormControlValueSource } from '@spartan-ng/brain/form-control-next';
import type { BrnPopoverPlacedBy, BrnPressAction } from '@spartan-ng/brain/popover-next';
import type { BrnSelectAlignedScroll, BrnSelectAlignmentMeasure, BrnSelectScrollAxis } from './brn-select-alignment';
import type { BrnSelectCommand } from './brn-select-command';
import type { BrnSelectClosedFields, BrnSelectClosingFields, BrnSelectOpenFields } from './brn-select-fields';
import type { BrnSelectListSource } from './brn-select-list-part';
import type { BrnSelectInitial } from './brn-select-phase';
import type {
	BrnSelectScrollDirection,
	BrnSelectScrollMeasure,
	BrnSelectScrollMetrics,
} from './brn-select-scroll-model';

export * from './brn-select-command';
export * from './brn-select-fields';
export * from './brn-select-measured-part';
export * from './brn-select-phase';
export * from './brn-select-scroll-model';

export type BrnSelectedValue<Value> =
	| { readonly kind: 'single'; readonly value: Value | null }
	| { readonly kind: 'multiple'; readonly values: readonly Value[] };

export type BrnSelectChangeReason = 'item-press' | 'none';
export type BrnSelectItemsMounted = 'on-focus' | 'on-open' | 'always';
export type BrnSelectTimer = 'selection-guard' | 'scroll-tick';
export type BrnSelectRequest = 'none' | 'open' | 'close' | 'toggle' | 'tab-forward' | 'tab-backward';

/** Where a key was pressed. A text field is one inside the popup. */
export type BrnSelectKeyTarget<Key> =
	| { readonly kind: 'trigger' }
	| { readonly kind: 'popup' }
	| { readonly kind: 'text-field' }
	| { readonly kind: 'item'; readonly key: Key };

export interface BrnSelectKeyPress<Key> {
	readonly on: BrnSelectKeyTarget<Key>;
	readonly key: string;
	readonly modifiers: readonly BrnModifierKey[];
	readonly composing: boolean;
	readonly at: number;
}

export interface BrnSelectEntry<Key, Value> {
	readonly key: Key;
	readonly value: Value;
	readonly label: string | null;
	readonly disabled: boolean;
}

export type { BrnSelectGesture, BrnSelectReleaseGuard } from './brn-select-gesture';

export type BrnSelectClick =
	| { readonly kind: 'pointer'; readonly pointerType: BrnPointerType }
	| { readonly kind: 'virtual'; readonly pointerData: boolean };

export interface BrnSelectContext<Value> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly filterable: boolean;
	readonly matching: BrnFilterMatching;
	readonly controlledQuery: string | null;
	readonly highlightItemOnHover: boolean;
	readonly alignItemWithTrigger: boolean;
	readonly itemsMounted: BrnSelectItemsMounted;
	readonly popupMounted: boolean;
	readonly openInput: BrnPressInput | null;
	readonly popupPlacedBy: BrnPopoverPlacedBy;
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

export type BrnSelectState<Key, Value, List, Mark, Part> =
	| ({ readonly kind: 'closed' } & BrnSelectClosedFields<Key, Value, List, Mark, Part>)
	| ({ readonly kind: 'open' } & BrnSelectOpenFields<Key, Value, List, Mark, Part>)
	| ({ readonly kind: 'closing' } & BrnSelectClosingFields<Key, Value, List, Mark, Part>)
	| { readonly kind: 'destroyed' };

export type BrnSelectClosed<Key, Value, List, Mark, Part> = Extract<
	BrnSelectState<Key, Value, List, Mark, Part>,
	{ readonly kind: 'closed' }
>;
export type BrnSelectOpen<Key, Value, List, Mark, Part> = Extract<
	BrnSelectState<Key, Value, List, Mark, Part>,
	{ readonly kind: 'open' }
>;
export type BrnSelectLive<Key, Value, List, Mark, Part> = Exclude<
	BrnSelectState<Key, Value, List, Mark, Part>,
	{ readonly kind: 'destroyed' }
>;

export type BrnSelectEvent<Key, Value, List, Mark, Part, Cause> =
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
	| { readonly type: 'indicator-added'; readonly key: Key; readonly indicator: Mark }
	| { readonly type: 'indicator-removed'; readonly indicator: Mark }
	| { readonly type: 'value-part-added'; readonly part: Part }
	| { readonly type: 'value-part-removed'; readonly part: Part }
	| { readonly type: 'item-text-added'; readonly key: Key; readonly text: Part }
	| { readonly type: 'item-text-removed'; readonly text: Part }
	| { readonly type: 'scroll-arrow-added' | 'scroll-arrow-removed' | 'label-added' | 'label-removed' }
	| { readonly type: 'item-equality-input' }
	| {
			readonly type: 'value-changed';
			readonly value: BrnSelectedValue<Value>;
			readonly source: BrnFormControlValueSource;
	  }
	| { readonly type: 'form-written'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'mode-changed'; readonly value: BrnSelectedValue<Value> }
	| { readonly type: 'popup-opened' }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'selection-guard-elapsed' }
	| { readonly type: 'trigger-focused' }
	| { readonly type: 'trigger-pressed' }
	| { readonly type: 'next-press-began' }
	| { readonly type: 'trigger-clicked' }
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
	| { readonly type: 'opening-settled'; readonly opening: number }
	| { readonly type: 'items-settled' }
	| { readonly type: 'created' }
	| { readonly type: 'initialised' }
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
	| { readonly type: 'query-edited'; readonly value: string }
	| { readonly type: 'query-written'; readonly value: string }
	| { readonly type: 'clear-pressed' }
	| { readonly type: 'input-focus-changed'; readonly focused: boolean }
	| { readonly type: 'highlight-reported'; readonly outcome: BrnSelectOutputOutcome }
	| { readonly type: 'change-proposed'; readonly outcome: BrnSelectOutputOutcome }
	| { readonly type: 'query-proposed'; readonly outcome: BrnSelectOutputOutcome }
	| { readonly type: 'destroyed' };

export type BrnSelectOutsideEvent = never;

export type BrnSelectOutputOutcome = 'emitted' | 'failed';

export interface BrnSelectResult {
	readonly handled: boolean;
	readonly stops: boolean;
	readonly request: BrnSelectRequest;
	readonly decision: BrnDecision;
}

export interface BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	readonly state: BrnSelectState<Key, Value, List, Mark, Part>;
	readonly commands: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];
	readonly result: BrnSelectResult;
}

export function brnInitialSelectState<Key, Value, List, Mark, Part>(
	value: BrnSelectedValue<Value>,
	initial: BrnSelectInitial<Value> = { kind: 'known', value },
): BrnSelectState<Key, Value, List, Mark, Part> {
	return {
		kind: 'closed',
		entries: [],
		list: { kind: 'none' },
		indicators: [],
		parts: { value: null, texts: [], scrollArrows: 0, labels: 0 },
		value,
		initial,
		typeahead: BRN_TYPEAHEAD_IDLE,
		triggerPress: 'none',
		items: { kind: 'unwanted' },
		queryReset: 'none',
		opening: 'none',
		reconcile: { kind: 'idle' },
		openings: 0,
		query: '',
	};
}

export const BRN_SELECT_IGNORED: BrnSelectResult = {
	handled: false,
	stops: false,
	request: 'none',
	decision: 'ignored',
};

export function brnSelectIgnored<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	return { state, commands: [], result: BRN_SELECT_IGNORED };
}

export function brnSelectStepped<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	commands: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[] = [],
	handled = false,
	request: BrnSelectRequest = 'none',
	stops = false,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	return { state, commands, result: { handled, stops, request, decision: 'accepted' } };
}
