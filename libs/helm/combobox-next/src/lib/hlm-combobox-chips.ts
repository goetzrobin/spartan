import { Directive } from '@angular/core';
import {
	BrnComboboxAnchor,
	BrnComboboxChip,
	BrnComboboxChipRemove,
	BrnComboboxChips,
} from '@spartan-ng/brain/combobox-next';
import { buttonVariants } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmComboboxBox } from './hlm-combobox-box';

@Directive({
	selector: '[hlmComboboxChips],hlm-combobox-chips',
	exportAs: 'hlmComboboxChips',
	providers: [provideHlmComboboxBox('chips')],
	hostDirectives: [BrnComboboxAnchor, BrnComboboxChips],
	host: { 'data-slot': 'combobox-chips' },
})
export class HlmComboboxChips {
	constructor() {
		classes(() => 'spartan-combobox-chips');
	}
}

@Directive({
	selector: '[hlmComboboxChip],hlm-combobox-chip',
	exportAs: 'hlmComboboxChip',
	hostDirectives: [BrnComboboxChip],
	host: { 'data-slot': 'combobox-chip' },
})
export class HlmComboboxChip {
	constructor() {
		classes(
			() =>
				'spartan-combobox-chip has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50',
		);
	}
}

@Directive({
	selector: 'button[hlmComboboxChipRemove]',
	exportAs: 'hlmComboboxChipRemove',
	hostDirectives: [{ directive: BrnComboboxChipRemove, inputs: ['disabled'] }],
	host: { 'data-slot': 'combobox-chip-remove' },
})
export class HlmComboboxChipRemove {
	constructor() {
		classes(() => ['spartan-combobox-chip-remove', buttonVariants({ variant: 'ghost', size: 'icon-xs' })]);
	}
}
