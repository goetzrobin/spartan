import { Directive, inject } from '@angular/core';
import { BrnComboboxSelectAll, BrnComboboxSelectAllIndicator } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxSelectAll],hlm-combobox-select-all',
	exportAs: 'hlmComboboxSelectAll',
	hostDirectives: [{ directive: BrnComboboxSelectAll, inputs: ['of', 'label', 'disabled', 'id'] }],
	host: { 'data-slot': 'combobox-select-all' },
})
export class HlmComboboxSelectAll {
	public readonly state = inject(BrnComboboxSelectAll).state;

	constructor() {
		classes(
			() =>
				'spartan-combobox-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmComboboxSelectAllIndicator],hlm-combobox-select-all-indicator',
	exportAs: 'hlmComboboxSelectAllIndicator',
	hostDirectives: [BrnComboboxSelectAllIndicator],
	host: { 'data-slot': 'combobox-select-all-indicator' },
})
export class HlmComboboxSelectAllIndicator {
	constructor() {
		classes(() => 'spartan-combobox-item-indicator');
	}
}
