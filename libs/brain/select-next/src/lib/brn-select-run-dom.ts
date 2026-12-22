import type { BrnSelectItemRef, BrnSelectListHandle } from './brn-select-runner';
import type { BrnSelectListSource } from './model/brn-select-list-part';
import type { BrnSelectEntry } from './model/brn-select-model';

export function brnSelectFollows(item: BrnSelectItemRef, other: BrnSelectItemRef): boolean {
	return (other.element.compareDocumentPosition(item.element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnSelectEntryOf(item: BrnSelectItemRef): BrnSelectEntry<BrnSelectItemRef, unknown> {
	return { key: item, value: item.value(), label: item.label(), disabled: item.disabled() };
}

export function brnSelectScroller(
	popup: HTMLElement | null,
	source: BrnSelectListSource<BrnSelectListHandle>,
): HTMLElement | null {
	switch (source.kind) {
		case 'popup': {
			return popup;
		}
		case 'list': {
			return source.ref.element;
		}
	}
}
