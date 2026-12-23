import { stringifyAsLabel } from '@spartan-ng/brain/core';
import { BRN_FILTER_COLLATION, type BrnFilterTest, brnFilterTests } from '@spartan-ng/brain/core/pure';

export interface BrnItemToString<Item> {
	(item: Item): string;
	readonly selected?: (value: unknown) => string;
}

export type BrnItemFilter = <Item>(item: Item, query: string, itemToString?: BrnItemToString<Item>) => boolean;

export interface BrnItemFilters {
	readonly contains: BrnItemFilter;
	readonly startsWith: BrnItemFilter;
	readonly endsWith: BrnItemFilter;
}

export interface BrnItemFilterOptions extends Intl.CollatorOptions {
	readonly locale?: Intl.LocalesArgument;
}

export interface BrnComboboxFilterOptions extends BrnItemFilterOptions {
	readonly selected?: () => unknown;
}

function onItems(test: BrnFilterTest): BrnItemFilter {
	return (item, query, itemToString) => test(stringifyAsLabel(item, itemToString), query, []);
}

export function brnItemFilters({ locale, ...collation }: BrnItemFilterOptions = {}): BrnItemFilters {
	const tests = brnFilterTests(new Intl.Collator(locale, { ...BRN_FILTER_COLLATION, ...collation }));
	return {
		contains: onItems(tests.contains),
		startsWith: onItems(tests.startsWith),
		endsWith: onItems(tests.endsWith),
	};
}

export function brnComboboxFilters({
	selected = () => null,
	...options
}: BrnComboboxFilterOptions = {}): BrnItemFilters {
	const filters = brnItemFilters(options);
	const isSelectedLabel = (label: string, query: string): boolean =>
		label !== '' && label.length === query.length && filters.contains(label, query);
	return {
		...filters,
		contains: (item, query, itemToString) => {
			if (item === null || item === undefined) return false;
			const label = stringifyAsLabel(selected(), itemToString?.selected ?? itemToString);
			return isSelectedLabel(label.trim(), query.trim()) || filters.contains(item, query, itemToString);
		},
	};
}
