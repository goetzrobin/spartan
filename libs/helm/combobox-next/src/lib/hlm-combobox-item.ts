import { Directive } from '@angular/core';
import { BrnComboboxItem, BrnComboboxItemIndicator } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxItem],hlm-combobox-item',
	exportAs: 'hlmComboboxItem',
	hostDirectives: [{ directive: BrnComboboxItem, inputs: ['value', 'label', 'disabled', 'id'] }],
	host: { 'data-slot': 'combobox-item' },
})
export class HlmComboboxItem {
	constructor() {
		classes(
			() =>
				'spartan-combobox-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmComboboxItemIndicator],hlm-combobox-item-indicator',
	exportAs: 'hlmComboboxItemIndicator',
	hostDirectives: [BrnComboboxItemIndicator],
	host: { 'data-slot': 'combobox-item-indicator' },
})
export class HlmComboboxItemIndicator {
	constructor() {
		classes(() => 'spartan-combobox-item-indicator');
	}
}
