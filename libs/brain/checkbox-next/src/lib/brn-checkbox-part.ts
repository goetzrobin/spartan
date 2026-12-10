import { Directive } from '@angular/core';
import { injectBrnCheckbox } from './brn-checkbox-token';

@Directive({
	selector: '[brnCheckboxPart]',
	host: {
		'[attr.data-state]': '_checkbox.marks().state',
		'[attr.data-checked]': '_checkbox.marks().checked',
		'[attr.data-unchecked]': '_checkbox.marks().unchecked',
		'[attr.data-indeterminate]': '_checkbox.marks().indeterminate',
		'[attr.data-disabled]': '_checkbox.marks().disabled',
		'[attr.data-readonly]': '_checkbox.marks().readonly',
		'[attr.data-required]': '_checkbox.marks().required',
		'[attr.data-touched]': '_checkbox.marks().touched',
		'[attr.data-dirty]': '_checkbox.marks().dirty',
		'[attr.data-filled]': '_checkbox.marks().filled',
		'[attr.data-focused]': '_checkbox.marks().focused',
		'[attr.data-focus-visible]': '_checkbox.marks().focusVisible',
		'[attr.data-valid]': '_checkbox.marks().valid',
		'[attr.data-invalid]': '_checkbox.marks().invalid',
		'[attr.data-matches-spartan-invalid]': '_checkbox.marks().spartanInvalid',
	},
})
export class BrnCheckboxPart {
	protected readonly _checkbox = injectBrnCheckbox('BrnCheckboxPart');
}
