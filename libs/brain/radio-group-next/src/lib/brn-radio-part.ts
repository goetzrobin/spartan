import { Directive } from '@angular/core';
import { injectBrnRadio } from './brn-radio-group-token';

@Directive({
	selector: '[brnRadioPart]',
	host: {
		'[attr.data-state]': '_radio.marks().state',
		'[attr.data-checked]': '_radio.marks().checked',
		'[attr.data-unchecked]': '_radio.marks().unchecked',
		'[attr.data-disabled]': '_radio.marks().disabled',
		'[attr.data-readonly]': '_radio.marks().readonly',
		'[attr.data-required]': '_radio.marks().required',
		'[attr.data-touched]': '_radio.marks().touched',
		'[attr.data-dirty]': '_radio.marks().dirty',
		'[attr.data-filled]': '_radio.marks().filled',
		'[attr.data-focused]': '_radio.marks().focused',
		'[attr.data-focus-visible]': '_radio.marks().focusVisible',
		'[attr.data-invalid]': '_radio.marks().invalid',
		'[attr.data-matches-spartan-invalid]': '_radio.marks().spartanInvalid',
	},
})
export class BrnRadioPart {
	protected readonly _radio = injectBrnRadio('BrnRadioPart');
}
