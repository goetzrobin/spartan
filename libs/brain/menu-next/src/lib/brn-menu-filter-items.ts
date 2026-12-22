import type { BrnFilterEntry, BrnFilterState } from '@spartan-ng/brain/core';
import { brnInDocumentOrder } from './brn-menu-dom';
import type { BrnMenuItemRef } from './brn-menu-store';

export interface BrnMenuFilterReading {
	readonly changed: readonly BrnFilterEntry<BrnMenuItemRef>[];
	/** The items in document order, or null when the filter has them in that order. */
	readonly order: readonly BrnMenuItemRef[] | null;
}

export function brnMenuFilterEntryOf(item: BrnMenuItemRef): BrnFilterEntry<BrnMenuItemRef> {
	const text = item.label()?.trim() ?? '';
	return {
		key: item,
		text: text === '' ? null : text,
		keywords: [],
		group: item.group(),
		disabled: item.focusability() !== 'enabled',
		retained: false,
		opensSubmenu: item.submenu() !== null,
	};
}

function sameEntry(a: BrnFilterEntry<BrnMenuItemRef>, b: BrnFilterEntry<BrnMenuItemRef>): boolean {
	return a.text === b.text && a.group === b.group && a.disabled === b.disabled;
}

export function brnMenuFilterRead(state: BrnFilterState<BrnMenuItemRef>): BrnMenuFilterReading {
	if (state.kind === 'destroyed') return { changed: [], order: null };
	const items = state.entries.map((entry) => entry.key);
	const order = [...items].sort(brnInDocumentOrder);
	return {
		changed: state.entries.flatMap((entry) => {
			const read = brnMenuFilterEntryOf(entry.key);
			return sameEntry(read, entry) ? [] : [read];
		}),
		order: order.every((item, index) => item === items[index]) ? null : order,
	};
}
