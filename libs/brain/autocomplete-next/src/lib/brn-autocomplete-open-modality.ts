import type { BrnPressInput } from '@spartan-ng/brain/core';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';

export function brnAutocompleteOpenModality(input: BrnPressInput | null): BrnFilterModality {
	return input === 'keyboard' || input === null ? 'keyboard' : 'pointer';
}
