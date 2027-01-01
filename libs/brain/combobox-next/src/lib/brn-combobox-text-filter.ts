import { brnFilterContains, brnFilterEndsWith, brnFilterStartsWith, stringifyAsLabel } from '@spartan-ng/brain/core';

export type BrnComboboxItemToString<Item> = (item: Item) => string;

export interface BrnComboboxTextFilter {
	contains<Item>(item: Item, query: string, itemToString?: BrnComboboxItemToString<Item>): boolean;
	startsWith<Item>(item: Item, query: string, itemToString?: BrnComboboxItemToString<Item>): boolean;
	endsWith<Item>(item: Item, query: string, itemToString?: BrnComboboxItemToString<Item>): boolean;
}

export interface BrnComboboxFilterOptions extends Intl.CollatorOptions {
	readonly locale?: Intl.LocalesArgument;
	readonly multiple?: boolean;
	readonly value?: unknown;
}

type TextTest = (text: string, query: string, keywords: readonly string[]) => boolean;

function itemTest(test: TextTest) {
	return <Item>(item: Item, query: string, itemToString?: BrnComboboxItemToString<Item>): boolean =>
		test(stringifyAsLabel(item, itemToString), query, []);
}

function matchesSelectedLabel(contains: TextTest, selectedLabel: string, query: string): boolean {
	const selected = selectedLabel.trim();
	const trimmed = query.trim();
	return selected !== '' && selected.length === trimmed.length && contains(selected, trimmed, []);
}

export function brnComboboxFilter(options: BrnComboboxFilterOptions = {}): BrnComboboxTextFilter {
	const { locale, multiple = false, value, ...collatorOptions } = options;
	const collator = new Intl.Collator(locale, {
		usage: 'search',
		sensitivity: 'base',
		ignorePunctuation: true,
		...collatorOptions,
	});
	const contains = brnFilterContains(collator);
	const itemContains = itemTest(contains);
	return {
		contains: <Item>(item: Item, query: string, itemToString?: BrnComboboxItemToString<Item>): boolean => {
			if (item === null || item === undefined) return false;
			if (multiple || query === '') return itemContains(item, query, itemToString);
			const selected = value === null || value === undefined ? '' : stringifyAsLabel(value, itemToString);
			return matchesSelectedLabel(contains, selected, query) || itemContains(item, query, itemToString);
		},
		startsWith: itemTest(brnFilterStartsWith(collator)),
		endsWith: itemTest(brnFilterEndsWith(collator)),
	};
}
