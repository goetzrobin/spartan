import type { BrnFilterGroupKey } from '@spartan-ng/brain/filter-next';

export type BrnComboboxEntryRole<Value> =
	{ readonly kind: 'item' } | { readonly kind: 'select-all'; readonly includes: (value: Value) => boolean };

export const BRN_COMBOBOX_ITEM_ROLE: BrnComboboxEntryRole<unknown> = { kind: 'item' };

export interface BrnComboboxEntry<Key, Value> {
	readonly key: Key;
	readonly value: Value;
	readonly label: string;
	readonly disabled: boolean;
	readonly group: BrnFilterGroupKey | null;
	readonly role: BrnComboboxEntryRole<Value>;
}
