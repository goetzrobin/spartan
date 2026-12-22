import { serializeValue, stringifyAsLabel } from '@spartan-ng/brain/core';
import type { BrnSelectedValue } from './model/brn-select-model';

export type BrnSelectItemToString = (value: never) => string;
export type BrnSelectItemEquality = (item: never, value: never) => boolean;

export interface BrnSelectLabelledItem {
	readonly value: unknown;
	readonly label: string | null;
}

export type BrnSelectItems = Readonly<Record<string, string>> | readonly BrnSelectLabelledItem[];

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

function listed(items: BrnSelectItems | undefined, value: unknown): string | null {
	if (items === undefined) return null;
	if (Array.isArray(items)) {
		const wanted = isRecord(value) && 'value' in value ? value['value'] : value;
		const match = (items as readonly BrnSelectLabelledItem[]).find((item) => item.value === wanted);
		return match === undefined ? null : match.label;
	}
	const record = items as Readonly<Record<string, string>>;
	const key = String(value);
	return Object.hasOwn(record, key) ? (record[key] ?? null) : null;
}

export function brnSelectValueLabel(
	value: unknown,
	items: BrnSelectItems | undefined,
	itemToStringLabel: BrnSelectItemToString | undefined,
): string {
	if (value === null || value === undefined) return listed(items, null) ?? '';
	if (itemToStringLabel !== undefined) return brnSelectStringLabel(value, itemToStringLabel);
	if (isRecord(value) && typeof value['label'] === 'string') return value['label'];
	return listed(items, value) ?? brnSelectStringLabel(value, undefined);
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
	return values.map((value) => brnSelectValueLabel(value, items, itemToStringLabel)).join(', ');
}
