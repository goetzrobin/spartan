import { Directive } from '@angular/core';
import { BrnCombobox } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmComboboxBox } from './hlm-combobox-box';
import { provideHlmComboboxConfigLayer } from './hlm-combobox.token';

@Directive({
	selector: '[hlmCombobox],hlm-combobox',
	exportAs: 'hlmCombobox',
	providers: [provideHlmComboboxConfigLayer(), provideHlmComboboxBox('none')],
	hostDirectives: [
		{
			directive: BrnCombobox,
			inputs: [
				'autoComplete',
				'hiddenInputFocusable',
				'forceInvalid',
				'multiple',
				'inputValue',
				'defaultInputValue',
				'autoHighlight',
				'highlightItemOnHover',
				'keepHighlight',
				'loopFocus',
				'skipDisabledItems',
				'jumpKeys',
				'openOnInputClick',
				'limit',
				'filter',
				'isItemEqualToValue',
				'itemToStringLabel',
				'itemToStringValue',
				'items',
			],
			outputs: ['inputValueChange', 'inputValueChangeDetails', 'itemHighlighted'],
		},
	],
	host: { 'data-slot': 'combobox' },
})
export class HlmCombobox {
	constructor() {
		classes(() => 'block');
	}
}
