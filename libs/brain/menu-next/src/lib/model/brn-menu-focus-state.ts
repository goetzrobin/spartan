import type { BrnFilterCommand, BrnFilterEvent, BrnFilterLive, BrnHighlightReason } from '@spartan-ng/brain/core/pure';
import type { BrnMenuFocusRequest, BrnMenuHighlightOrigin } from './brn-menu-model';

export type BrnMenuFilterRendering = 'settled' | 'pending';

export type BrnMenuInputFocus = 'settled' | 'returning';

export interface BrnMenuRovingFocus<Item> {
	readonly kind: 'roving';
	readonly items: readonly Item[];
	readonly highlighted: Item | null;
	readonly entry: Item | null;
	readonly highlightedBy: BrnMenuHighlightOrigin;
	readonly focusing: BrnMenuFocusRequest<Item> | null;
	readonly highlightReason: BrnHighlightReason;
}

export interface BrnMenuVirtualFocus<Item, Input> {
	readonly kind: 'virtual';
	readonly filter: BrnFilterLive<Item>;
	readonly input: Input | null;
	readonly rendering: BrnMenuFilterRendering;
	readonly inputFocus: BrnMenuInputFocus;
}

export type BrnMenuFocus<Item, Input> = BrnMenuRovingFocus<Item> | BrnMenuVirtualFocus<Item, Input>;

export type BrnMenuFilterEvent<Item> = Exclude<
	BrnFilterEvent<Item>,
	{ readonly type: 'popup-opened' | 'popup-closed' | 'popup-hidden' | 'destroyed' }
>;

export type BrnMenuFilterCommand<Item> = BrnFilterCommand<Item>;
