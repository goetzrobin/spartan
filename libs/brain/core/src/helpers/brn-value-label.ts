import { stringifyAsLabel } from './resolve-value-label';

export interface BrnLabelledItem {
	readonly value: unknown;
	readonly label: string | null;
}

export interface BrnLabelledItemGroup {
	readonly [key: string]: unknown;
	readonly items: readonly BrnLabelledItem[];
}

export type BrnLabelledItems =
	Readonly<Record<string, string>> | readonly BrnLabelledItem[] | readonly BrnLabelledItemGroup[];

export type BrnValueLabelSource = Readonly<Record<string, unknown>> | readonly unknown[] | null | undefined;

type BrnValueToLabel = (value: unknown) => string;

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === 'object' && value !== null;
}

function isList(value: unknown): value is readonly unknown[] {
	return Array.isArray(value);
}

function isGroup(entry: unknown): entry is { readonly items: readonly unknown[] } {
	return isObject(entry) && isList(entry['items']);
}

function isAbsent(value: unknown): value is null | undefined {
	return value === null || value === undefined;
}

function leaves(items: readonly unknown[]): readonly unknown[] {
	return isGroup(items[0]) ? items.flatMap((entry) => (isGroup(entry) ? entry.items : [])) : items;
}

function listedLabel(items: BrnValueLabelSource, value: unknown): unknown {
	if (isAbsent(items)) return undefined;
	if (!isList(items)) {
		const key = String(value);
		return Object.hasOwn(items, key) ? items[key] : undefined;
	}
	if (isObject(value) && !('value' in value)) return undefined;
	const wanted = isObject(value) ? value['value'] : value;
	const match = leaves(items).find((item) => isObject(item) && item['value'] === wanted);
	return isObject(match) ? match['label'] : undefined;
}

export function brnValueLabel(
	value: unknown,
	items: BrnValueLabelSource,
	itemToStringLabel: BrnValueToLabel | undefined,
): string {
	if (itemToStringLabel !== undefined && !isAbsent(value)) return stringifyAsLabel(value, itemToStringLabel);
	if (isObject(value) && !isAbsent(value['label'])) return String(value['label']);
	const label = listedLabel(items, value);
	return isAbsent(label) ? stringifyAsLabel(value) : String(label);
}

export function brnValueLabels(
	values: readonly unknown[],
	items: BrnValueLabelSource,
	itemToStringLabel: BrnValueToLabel | undefined,
): string {
	return values.map((value) => brnValueLabel(value, items, itemToStringLabel)).join(', ');
}

export function brnHasNullItemLabel(items: BrnValueLabelSource): boolean {
	if (isAbsent(items)) return false;
	if (!isList(items)) return 'null' in items;
	return leaves(items).some((item) => isObject(item) && isAbsent(item['value']) && !isAbsent(item['label']));
}
