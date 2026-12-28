import {
	type BrnLabelledItem,
	type BrnLabelledItems,
	brnValueLabel,
	brnValueLabels,
	serializeValue,
	stringifyAsLabel,
} from '@spartan-ng/brain/core';
import type { BrnSelectedValue } from './model/brn-select-model';

export type BrnSelectItemToString = (value: never) => string;
export type BrnSelectItemEquality = (item: never, value: never) => boolean;

export type BrnSelectLabelledItem = BrnLabelledItem;

export type BrnSelectItems = BrnLabelledItems;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === 'object' && value !== null;
}

export function brnSelectStringValue(value: unknown, itemToStringValue: BrnSelectItemToString | undefined): string {
	if (value === null || value === undefined) return '';
	if (itemToStringValue !== undefined) return (itemToStringValue as (value: unknown) => string)(value);
	if (isRecord(value) && 'value' in value && 'label' in value) return serializeValue(value['value']);
	return serializeValue(value);
}

export function brnSelectStringLabel(value: unknown, itemToStringLabel: BrnSelectItemToString | undefined): string {
	return stringifyAsLabel(value, itemToStringLabel as ((value: unknown) => string) | undefined);
}

export function brnSelectValueLabel(
	value: unknown,
	items: BrnSelectItems | undefined,
	itemToStringLabel: BrnSelectItemToString | undefined,
): string {
	return brnValueLabel(value ?? null, items, itemToStringLabel as ((value: unknown) => string) | undefined);
}

export function brnSelectValues(value: unknown): readonly unknown[] {
	return Array.isArray(value) ? value : [];
}

export function brnSelectedValueOf(value: unknown, multiple: boolean): BrnSelectedValue<unknown> {
	if (multiple) return { kind: 'multiple', values: brnSelectValues(value) };
	return { kind: 'single', value: value ?? null };
}

export function brnSelectSameValue(a: unknown, b: unknown): boolean {
	if (Object.is(a, b)) return true;
	if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
	return a.every((item, index) => Object.is(item, b[index]));
}

export function brnSelectFilled(value: unknown): boolean {
	if (value === null || value === undefined) return false;
	return !Array.isArray(value) || value.length > 0;
}

export function brnSelectSerializedFilled(
	value: unknown,
	itemToStringValue: BrnSelectItemToString | undefined,
): boolean {
	if (Array.isArray(value)) return value.length > 0;
	return brnSelectStringValue(value, itemToStringValue) !== '';
}

export function brnSelectValueLabels(
	values: readonly unknown[],
	items: BrnSelectItems | undefined,
	itemToStringLabel: BrnSelectItemToString | undefined,
): string {
	return brnValueLabels(
		values.map((value) => value ?? null),
		items,
		itemToStringLabel as ((value: unknown) => string) | undefined,
	);
}
