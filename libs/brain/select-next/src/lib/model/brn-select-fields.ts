import type { BrnListHighlight, BrnOpenHighlight, BrnPressInput, BrnTypeaheadState } from '@spartan-ng/brain/core';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import type { BrnSelectActivation } from './brn-select-activation';
import type { BrnSelectAlignment } from './brn-select-alignment';
import type { BrnSelectGesture } from './brn-select-gesture';
import type { BrnSelectListPart } from './brn-select-list-part';
import type { BrnSelectIndicatorSlot, BrnSelectParts } from './brn-select-measured-part';
import type { BrnSelectEntry, BrnSelectedValue } from './brn-select-model';
import type { BrnSelectInitial, BrnSelectOpenPhase, BrnSelectReconcile } from './brn-select-phase';
import type { BrnSelectArrows, BrnSelectAutoScroll } from './brn-select-scroll-model';

export type BrnSelectTriggerPress = 'none' | 'awaiting-click';

export interface BrnSelectBase<Key, Value, List, Mark, Part> {
	readonly entries: readonly BrnSelectEntry<Key, Value>[];
	readonly list: BrnSelectListPart<List>;
	readonly indicators: readonly BrnSelectIndicatorSlot<Key, Mark>[];
	readonly parts: BrnSelectParts<Key, Part>;
	readonly value: BrnSelectedValue<Value>;
	readonly initial: BrnSelectInitial<Value>;
	readonly typeahead: BrnTypeaheadState;
	readonly triggerPress: BrnSelectTriggerPress;
	readonly opening: BrnOpenHighlight;
	readonly reconcile: BrnSelectReconcile;
	readonly openings: number;
	readonly query: string;
}

export type BrnSelectItemsPhase =
	| { readonly kind: 'unwanted' }
	| { readonly kind: 'mounting'; readonly autofill: string }
	| { readonly kind: 'wanted' };

export type BrnSelectQueryReset = 'none' | 'after-highlight';

export interface BrnSelectClosedFields<Key, Value, List, Mark, Part> extends BrnSelectBase<
	Key,
	Value,
	List,
	Mark,
	Part
> {
	readonly items: BrnSelectItemsPhase;
	readonly queryReset: BrnSelectQueryReset;
}

export interface BrnSelectOpenFields<Key, Value, List, Mark, Part> extends BrnSelectBase<Key, Value, List, Mark, Part> {
	readonly heldAnchor: Key | null;
	readonly modality: BrnFilterModality;
	readonly inputFocused: boolean;
	readonly anchored: boolean;
	readonly highlight: BrnListHighlight<Key>;
	readonly activation: BrnSelectActivation<Key>;
	readonly gesture: BrnSelectGesture<Key>;
	readonly alignment: BrnSelectAlignment;
	readonly arrows: BrnSelectArrows;
	readonly openedBy: BrnPressInput | null;
	readonly autoScroll: BrnSelectAutoScroll | null;
	readonly phase: BrnSelectOpenPhase;
}

export interface BrnSelectClosingFields<Key, Value, List, Mark, Part> extends BrnSelectBase<
	Key,
	Value,
	List,
	Mark,
	Part
> {
	readonly highlight: BrnListHighlight<Key>;
	readonly alignment: BrnSelectAlignment;
	readonly arrows: BrnSelectArrows;
	readonly openedBy: BrnPressInput | null;
}
