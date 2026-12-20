import { Directive } from '@angular/core';
import { BrnAutocompleteList } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAutocompleteList],hlm-autocomplete-list',
	exportAs: 'hlmAutocompleteList',
	hostDirectives: [BrnAutocompleteList],
	host: { 'data-slot': 'autocomplete-list' },
})
export class HlmAutocompleteList {
	constructor() {
		classes(() => 'spartan-autocomplete-list overflow-y-auto overscroll-contain');
	}
}
