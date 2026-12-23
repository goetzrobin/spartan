import { type BrnItemFilterOptions, type BrnItemFilters, brnItemFilters } from '@spartan-ng/brain/combobox-next';

export function brnAutocompleteFilters(options: BrnItemFilterOptions = {}): BrnItemFilters {
	return brnItemFilters(options);
}
