import { Directive } from '@angular/core';
import { BrnAutocomplete } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAutocomplete],hlm-autocomplete',
	exportAs: 'hlmAutocomplete',
	hostDirectives: [
		{
			directive: BrnAutocomplete,
			inputs: [
				'mode',
				'autoHighlight',
				'highlightItemOnHover',
				'keepHighlight',
				'loopFocus',
				'openOnInputClick',
				'submitOnItemClick',
				'limit',
				'filter',
				'itemToStringValue',
				'locale',
				'readOnly',
			],
			outputs: ['itemHighlighted'],
		},
	],
	host: { 'data-slot': 'autocomplete' },
})
export class HlmAutocomplete {
	constructor() {
		classes(() => 'block');
	}
}
