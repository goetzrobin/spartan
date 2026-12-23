import { type BrnSelectItemToString, brnSelectStringLabel } from '@spartan-ng/brain/select-next';
import { BRN_COMBOBOX_CONTAINS, type BrnComboboxFilter, type BrnComboboxMatching } from './brn-combobox-matching';
import { type BrnComboboxItems, brnComboboxSourceOf } from './model/brn-combobox-items';

export function brnComboboxMatchingOf(
	filter: BrnComboboxFilter | null | undefined,
	itemToStringLabel: BrnSelectItemToString | undefined,
	items: BrnComboboxItems<unknown, unknown> | null,
	equal: (item: unknown, value: unknown) => boolean,
): BrnComboboxMatching {
	if (filter === undefined) return BRN_COMBOBOX_CONTAINS;
	if (filter === null) return { kind: 'off' };
	const test = filter as (value: unknown, query: string, toString: (value: unknown) => string) => boolean;
	const accessors = items?.accessors ?? null;
	if (items === null || accessors === null) {
		return {
			kind: 'value',
			test: (value, query) => test(value, query, (item) => brnSelectStringLabel(item, itemToStringLabel)),
		};
	}
	const ownLabel = (item: unknown) => brnSelectStringLabel(item, itemToStringLabel);
	const selected = (value: unknown) => {
		const source = brnComboboxSourceOf(items, value, equal);
		return source.found ? accessors.getLabel(source.item) : ownLabel(value);
	};
	const itemLabel = Object.assign((item: unknown) => accessors.getLabel(item), { selected });
	const valueLabel = Object.assign((value: unknown) => ownLabel(value), { selected });
	return {
		kind: 'value',
		test: (value, query) => {
			const source = brnComboboxSourceOf(items, value, equal);
			return source.found ? test(source.item, query, itemLabel) : test(value, query, valueLabel);
		},
	};
}
