import { Directive } from '@angular/core';
import { BrnAutocompleteInput, BrnAutocompleteInputGroup } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAutocompleteInputGroup],hlm-autocomplete-input-group',
	exportAs: 'hlmAutocompleteInputGroup',
	hostDirectives: [BrnAutocompleteInputGroup],
	host: { 'data-slot': 'input-group' },
})
export class HlmAutocompleteInputGroup {
	constructor() {
		classes(
			() =>
				'group/input-group spartan-input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto',
		);
	}
}

@Directive({
	selector: 'input[hlmAutocompleteInput]',
	exportAs: 'hlmAutocompleteInput',
	hostDirectives: [{ directive: BrnAutocompleteInput, inputs: ['id', 'disabled', 'autocomplete', 'aria-invalid'] }],
	host: { 'data-slot': 'autocomplete-input' },
})
export class HlmAutocompleteInput {
	constructor() {
		classes(() => 'w-auto');
	}
}
