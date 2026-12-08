import { BRN_COMPOSITE_NO_INDEX, type BrnCompositeSlots, brnCompositeSlots } from './brn-composite-list';
import type { BrnCompositeState } from './brn-composite-model';

export function brnCompositeItems<Item>(state: BrnCompositeState<Item>): readonly (Item | null)[] {
	return brnCompositeSlots(state.entries).map((entry) => entry?.item ?? null);
}

export function brnCompositeRegistered<Item>(state: BrnCompositeState<Item>): readonly Item[] {
	return state.entries.map((entry) => entry.item);
}

export function brnCompositeHighlighted<Item>(state: BrnCompositeState<Item>): Item | null {
	return brnCompositeItems(state)[state.index] ?? null;
}

export function brnCompositeIndexIn<Item>(items: readonly (Item | null)[], item: Item): number {
	return items.indexOf(item);
}

export function brnCompositeTabIndex(index: number, highlightedIndex: number, disabled: boolean): 0 | -1 {
	return !disabled && index !== BRN_COMPOSITE_NO_INDEX && index === highlightedIndex ? 0 : -1;
}

export function brnCompositeSlotsOf<Item>(state: BrnCompositeState<Item>): BrnCompositeSlots<Item> {
	return brnCompositeSlots(state.entries);
}
