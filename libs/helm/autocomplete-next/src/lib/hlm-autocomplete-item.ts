import { Directive } from '@angular/core';
import { BrnAutocompleteItem } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAutocompleteItem],hlm-autocomplete-item',
	exportAs: 'hlmAutocompleteItem',
	hostDirectives: [{ directive: BrnAutocompleteItem, inputs: ['value', 'disabled', 'id'] }],
	host: { 'data-slot': 'autocomplete-item' },
})
export class HlmAutocompleteItem {
	constructor() {
		classes(
			() =>
				'spartan-autocomplete-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-hidden:hidden [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}
