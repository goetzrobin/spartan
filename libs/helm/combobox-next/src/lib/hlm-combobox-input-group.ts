import { Directive } from '@angular/core';
import { BrnComboboxInputGroup } from '@spartan-ng/brain/combobox-next';
import { HlmInputGroup } from '@spartan-ng/helm/input-group';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmComboboxBox } from './hlm-combobox-box';

@Directive({
	selector: '[hlmComboboxInputGroup],hlm-combobox-input-group',
	exportAs: 'hlmComboboxInputGroup',
	providers: [provideHlmComboboxBox('input-group')],
	hostDirectives: [BrnComboboxInputGroup, HlmInputGroup],
})
export class HlmComboboxInputGroup {
	constructor() {
		classes(() => 'w-auto');
	}
}
