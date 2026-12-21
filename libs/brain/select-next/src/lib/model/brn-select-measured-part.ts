export interface BrnSelectTextSlot<Key, Part> {
	readonly key: Key;
	readonly text: Part;
}

export interface BrnSelectParts<Key, Part> {
	readonly value: Part | null;
	readonly texts: readonly BrnSelectTextSlot<Key, Part>[];
	readonly scrollArrows: number;
	readonly labels: number;
}

export interface BrnSelectIndicatorSlot<Key, Mark> {
	readonly key: Key;
	readonly indicator: Mark;
}

export interface BrnSelectIndicatorNotice<Key, Mark> extends BrnSelectIndicatorSlot<Key, Mark> {
	readonly shown: boolean;
}
