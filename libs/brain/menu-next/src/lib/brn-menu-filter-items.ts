import type { BrnFilterEntry } from '@spartan-ng/brain/core';
import type { BrnFilterState } from '@spartan-ng/brain/filter-next';
import { brnInDocumentOrder } from './brn-menu-dom';
import type { BrnMenuItemRef } from './brn-menu-store';

export interface BrnMenuFilterReading {
	readonly changed: readonly BrnFilterEntry<BrnMenuItemRef>[];
	readonly order: readonly BrnMenuItemRef[];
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

/** What the rendered items say now that the filter does not know yet, and the order they stand in. */
export function brnMenuFilterRead(state: BrnFilterState<BrnMenuItemRef>): BrnMenuFilterReading {
	if (state.kind === 'destroyed') return { changed: [], order: [] };
	return {
		changed: state.entries.flatMap((entry) => {
			const read = brnMenuFilterEntryOf(entry.key);
			return sameEntry(read, entry) ? [] : [read];
		}),
		order: state.entries.map((entry) => entry.key).sort(brnInDocumentOrder),
	};
}
