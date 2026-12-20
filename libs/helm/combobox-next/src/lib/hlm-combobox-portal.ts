import { Directive } from '@angular/core';
import { BrnComboboxPortal } from '@spartan-ng/brain/combobox-next';

@Directive({
	selector: '[hlmComboboxPortal]',
	exportAs: 'hlmComboboxPortal',
	hostDirectives: [BrnComboboxPortal],
})
export class HlmComboboxPortal {}
