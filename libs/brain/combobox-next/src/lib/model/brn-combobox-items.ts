export interface BrnComboboxItemAccessors<Item, Value> {
	getValue(item: Item): Value;
	getLabel(item: Item): string;
}

export interface BrnComboboxItemsGroup<Item> {
	readonly items: readonly Item[];
}

export type BrnComboboxItemsData<Item> = readonly Item[] | readonly BrnComboboxItemsGroup<Item>[];

export interface BrnComboboxItems<Item, Value> {
	readonly kind: 'brn-combobox-items';
	readonly data: BrnComboboxItemsData<Item> | undefined;
	readonly accessors: BrnComboboxItemAccessors<Item, Value> | null;
}

export function brnComboboxItems<Item, Value>(
	data: BrnComboboxItemsData<Item> | undefined,
	accessors: BrnComboboxItemAccessors<Item, Value>,
): BrnComboboxItems<Item, Value> {
	return { kind: 'brn-combobox-items', data, accessors };
}

export function brnComboboxPlainItems(data: readonly unknown[] | undefined): BrnComboboxItems<unknown, unknown> {
	return { kind: 'brn-combobox-items', data, accessors: null };
}

export function brnComboboxIsItems(value: unknown): value is BrnComboboxItems<unknown, unknown> {
	return typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'brn-combobox-items';
}

export function brnComboboxIsItemsGroup(entry: unknown): entry is BrnComboboxItemsGroup<unknown> {
	return typeof entry === 'object' && entry !== null && 'items' in entry && Array.isArray(entry.items);
}

export function brnComboboxCollectionValues(items: BrnComboboxItems<unknown, unknown> | null): readonly unknown[] {
	if (items === null) return [];
	const accessors = items.accessors;
	const leaves = brnComboboxLeafItems(items).filter((item) => item !== null && item !== undefined);
	return accessors === null ? leaves : leaves.map((item) => accessors.getValue(item));
}

export function brnComboboxLeafItems(items: BrnComboboxItems<unknown, unknown>): readonly unknown[] {
	const data = items.data ?? [];
	return data.flatMap((entry) => (brnComboboxIsItemsGroup(entry) ? entry.items : [entry]));
}

export function brnComboboxSourceOf(
	items: BrnComboboxItems<unknown, unknown>,
	value: unknown,
	equal: (item: unknown, value: unknown) => boolean,
): { readonly found: true; readonly item: unknown } | { readonly found: false } {
	const accessors = items.accessors;
	if (accessors === null || value === null || value === undefined) return { found: false };
	for (const leaf of brnComboboxLeafItems(items)) {
		if (leaf !== null && leaf !== undefined && equal(accessors.getValue(leaf), value))
			return { found: true, item: leaf };
	}
	return { found: false };
}

export function brnComboboxCollectionLabel(
	items: BrnComboboxItems<unknown, unknown> | null,
	value: unknown,
	equal: (item: unknown, value: unknown) => boolean,
	fallback: () => string,
): string {
	const accessors = items?.accessors ?? null;
	if (items === null || accessors === null) return fallback();
	const source = brnComboboxSourceOf(items, value, equal);
	return source.found ? accessors.getLabel(source.item) : fallback();
}
