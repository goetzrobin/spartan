import { Directive } from '@angular/core';
import { BrnAutocomplete } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmAutocompleteConfigLayer } from './hlm-autocomplete.token';

@Directive({
	selector: '[hlmAutocomplete],hlm-autocomplete',
	exportAs: 'hlmAutocomplete',
	providers: [provideHlmAutocompleteConfigLayer()],
	hostDirectives: [
		{
			directive: BrnAutocomplete,
			inputs: [
				'mode',
				'autoHighlight',
				'highlightItemOnHover',
				'keepHighlight',
				'loopFocus',
				'skipDisabledItems',
				'jumpKeys',
				'openOnInputClick',
				'submitOnItemClick',
				'announceEqualValue',
				'inline',
				'limit',
				'filter',
				'itemToStringValue',
				'locale',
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
