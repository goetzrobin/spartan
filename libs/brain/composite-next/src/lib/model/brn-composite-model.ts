import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';

export type BrnCompositeOrientation = BrnOrientation | 'both';

export type BrnCompositeKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End';

export type BrnCompositeModifierKey = 'Shift' | 'Control' | 'Alt' | 'Meta';

export interface BrnCompositeItemInputs {
	readonly index: number | null;
	readonly disabled: boolean;
	readonly focusableWhenDisabled: boolean;
	readonly active: boolean;
}

export interface BrnCompositeMeasure {
	readonly connected: boolean;
	readonly visible: boolean;
	readonly hidden: boolean;
	readonly nativeDisabled: boolean;
}

export interface BrnCompositeEntry<Item> {
	readonly item: Item;
	readonly inputs: BrnCompositeItemInputs;
	readonly measure: BrnCompositeMeasure;
}

export interface BrnCompositeObservation<Item> {
	readonly item: Item;
	readonly measure: BrnCompositeMeasure;
}

export type BrnCompositeCaret =
	| { readonly kind: 'none' }
	| { readonly kind: 'field'; readonly start: number | null; readonly end: number | null; readonly length: number };

export interface BrnCompositeGridItemSize {
	readonly width: number;
	readonly height: number;
}

export interface BrnCompositeGrid {
	readonly cols: number;
	readonly dense: boolean;
	readonly itemSizes: readonly BrnCompositeGridItemSize[] | null;
}

export interface BrnCompositeLoop {
	readonly key: BrnCompositeKey;
	readonly previousIndex: number;
	readonly nextIndex: number;
}

export interface BrnCompositeLoopAnswer {
	readonly loop: BrnCompositeLoop;
	readonly index: number;
}

export interface BrnCompositeKeyPress {
	readonly key: BrnCompositeKey;
	readonly modifiers: readonly BrnCompositeModifierKey[];
	readonly caret: BrnCompositeCaret;
	readonly direction: BrnTextDirection;
	readonly cancelled: boolean;
}

export interface BrnCompositePendingLoop {
	readonly press: BrnCompositeKeyPress;
	readonly asked: BrnCompositeLoop;
	readonly answers: readonly BrnCompositeLoopAnswer[];
}

export type BrnCompositeLoopTarget = (loop: BrnCompositeLoop) => number;

export interface BrnCompositeContext {
	readonly orientation: BrnCompositeOrientation;
	readonly loopFocus: boolean;
	readonly enableHomeAndEndKeys: boolean;
	readonly stopEventPropagation: boolean;
	readonly modifierKeys: readonly BrnCompositeModifierKey[];
	readonly highlightItemOnHover: boolean;
	readonly disabled: boolean;
	readonly grid: BrnCompositeGrid | null;
	readonly asksLoopTarget: boolean;
}

export interface BrnCompositeList<Item> {
	readonly entries: readonly BrnCompositeEntry<Item>[];
	readonly disabledIndices: readonly number[] | null;
	readonly rootVisible: boolean;
	readonly observed: boolean;
	readonly pendingLoop: BrnCompositePendingLoop | null;
	readonly index: number;
}

export type BrnCompositeState<Item> =
	| ({ readonly kind: 'defaulted' } & BrnCompositeList<Item>)
	| ({ readonly kind: 'pointed' } & BrnCompositeList<Item>)
	| ({ readonly kind: 'focused' } & BrnCompositeList<Item>)
	| ({ readonly kind: 'destroyed' } & BrnCompositeList<Item>);

export type BrnCompositeEvent<Item, Field = never> =
	| { readonly type: 'item-added'; readonly item: Item; readonly inputs: BrnCompositeItemInputs }
	| { readonly type: 'item-removed'; readonly item: Item; readonly rootConnected: boolean }
	| {
			readonly type: 'item-input-changed';
			readonly item: Item;
			readonly inputs: Partial<BrnCompositeItemInputs>;
	  }
	| {
			readonly type: 'items-observed';
			readonly observed: readonly BrnCompositeObservation<Item>[];
			readonly rootVisible: boolean;
	  }
	| { readonly type: 'disabled-indices-input-changed'; readonly indices: readonly number[] | null }
	| { readonly type: 'highlight-input-changed'; readonly index: number }
	| { readonly type: 'highlight-requested'; readonly index: number }
	| { readonly type: 'tab-stop-sync-requested' }
	| {
			readonly type: 'key-pressed';
			readonly key: BrnCompositeKey;
			readonly modifiers: readonly BrnCompositeModifierKey[];
			readonly caret: BrnCompositeCaret;
			readonly direction: BrnTextDirection;
			readonly cancelled: boolean;
	  }
	| { readonly type: 'loop-target-resolved'; readonly index: number }
	| { readonly type: 'item-focused'; readonly item: Item }
	| { readonly type: 'field-focused'; readonly field: Field }
	| { readonly type: 'focus-left' }
	| { readonly type: 'item-pressed'; readonly item: Item }
	| { readonly type: 'item-hovered'; readonly item: Item }
	| { readonly type: 'destroyed' };

export type BrnCompositeOutsideEvent = never;

export type BrnCompositeCommand<Item, Field = never> =
	| { readonly type: 'focus-item'; readonly item: Item }
	| { readonly type: 'scroll-into-view'; readonly item: Item }
	| { readonly type: 'select-field-text'; readonly field: Field }
	| { readonly type: 'report-highlight'; readonly index: number }
	| { readonly type: 'ask-loop-target'; readonly loop: BrnCompositeLoop };

export interface BrnCompositeResult {
	readonly preventDefault: boolean;
	readonly stopPropagation: boolean;
}

export interface BrnCompositeStep<Item, Field = never> {
	readonly state: BrnCompositeState<Item>;
	readonly commands: readonly BrnCompositeCommand<Item, Field>[];
	readonly result: BrnCompositeResult;
}

export const BRN_COMPOSITE_UNMEASURED: BrnCompositeMeasure = {
	connected: true,
	visible: true,
	hidden: false,
	nativeDisabled: false,
};

export const BRN_COMPOSITE_DEFAULT_INDEX = 0;

export function brnInitialCompositeState<Item>(): BrnCompositeState<Item> {
	return {
		kind: 'defaulted',
		entries: [],
		disabledIndices: null,
		rootVisible: true,
		observed: false,
		pendingLoop: null,
		index: BRN_COMPOSITE_DEFAULT_INDEX,
	};
}
