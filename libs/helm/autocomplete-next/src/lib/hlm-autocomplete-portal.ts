import { Directive } from '@angular/core';
import { BrnAutocompletePortal } from '@spartan-ng/brain/autocomplete-next';

@Directive({
	selector: '[hlmAutocompletePortal]',
	exportAs: 'hlmAutocompletePortal',
	hostDirectives: [BrnAutocompletePortal],
})
export class HlmAutocompletePortal {}
