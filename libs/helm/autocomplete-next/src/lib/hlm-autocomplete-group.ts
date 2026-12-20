import { Directive } from '@angular/core';
import { BrnAutocompleteGroup, BrnAutocompleteGroupLabel } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAutocompleteGroup],hlm-autocomplete-group',
	exportAs: 'hlmAutocompleteGroup',
	hostDirectives: [BrnAutocompleteGroup],
	host: { 'data-slot': 'autocomplete-group' },
})
export class HlmAutocompleteGroup {
	constructor() {
		classes(() => 'data-hidden:hidden');
	}
}

@Directive({
	selector: '[hlmAutocompleteLabel],hlm-autocomplete-label',
	exportAs: 'hlmAutocompleteLabel',
	hostDirectives: [{ directive: BrnAutocompleteGroupLabel, inputs: ['id', 'aria-hidden'] }],
	host: { 'data-slot': 'autocomplete-label' },
})
export class HlmAutocompleteLabel {
	constructor() {
		classes(() => 'spartan-autocomplete-label');
	}
}
