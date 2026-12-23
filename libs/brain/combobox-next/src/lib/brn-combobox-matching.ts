import { BRN_FILTER_COLLATION, brnFilterContains } from '@spartan-ng/brain/core/pure';
import { type BrnFilterMatching, type BrnFilterResult, brnFilterMatches } from '@spartan-ng/brain/filter-next';
import type { BrnItemToString } from './brn-combobox-filters';
import type { BrnComboboxEntry } from './model/brn-combobox-model';

export type BrnComboboxFilter = (itemValue: never, query: string, itemToString: BrnItemToString<unknown>) => boolean;

export type BrnComboboxMatching =
	BrnFilterMatching | { readonly kind: 'value'; readonly test: (value: unknown, query: string) => boolean };

export const BRN_COMBOBOX_COLLATOR = new Intl.Collator(undefined, BRN_FILTER_COLLATION);

export const BRN_COMBOBOX_CONTAINS: BrnComboboxMatching = {
	kind: 'test',
	test: brnFilterContains(BRN_COMBOBOX_COLLATOR),
};

export function brnComboboxTextEquals(a: string, b: string): boolean {
	return a.length === b.length && BRN_COMBOBOX_COLLATOR.compare(a, b) === 0;
}

export function brnComboboxMatch<Key>(
	entries: readonly BrnComboboxEntry<Key, unknown>[],
	query: string,
	matching: BrnComboboxMatching,
): BrnFilterResult<Key> {
	switch (matching.kind) {
		case 'value': {
			const keys = entries.filter((entry) => matching.test(entry.value, query)).map((entry) => entry.key);
			return { kind: 'matched', keys, sorted: false };
		}
		case 'off':
		case 'test':
		case 'score': {
			return brnFilterMatches(
				entries.map((entry) => ({
					key: entry.key,
					text: entry.label,
					keywords: [],
					group: entry.group,
					disabled: entry.disabled,
					retained: false,
					opensSubmenu: false,
				})),
				query,
				matching,
			);
		}
	}
}
