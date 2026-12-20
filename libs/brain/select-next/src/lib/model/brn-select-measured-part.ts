import type { BrnSelectBox } from './brn-select-alignment';

export interface BrnSelectMeasuredPart {
	readonly box: () => BrnSelectBox | null;
}

export interface BrnSelectTextSlot<Key> {
	readonly key: Key;
	readonly text: BrnSelectMeasuredPart;
}

export interface BrnSelectParts<Key> {
	readonly value: BrnSelectMeasuredPart | null;
	readonly texts: readonly BrnSelectTextSlot<Key>[];
	readonly scrollArrows: number;
}
