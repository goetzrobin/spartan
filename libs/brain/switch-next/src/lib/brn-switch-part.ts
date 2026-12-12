import { Directive } from '@angular/core';
import { injectBrnSwitch } from './brn-switch-token';

@Directive({
	selector: '[brnSwitchPart]',
	host: {
		'[attr.data-state]': '_switch.marks().state',
		'[attr.data-checked]': '_switch.marks().checked',
		'[attr.data-unchecked]': '_switch.marks().unchecked',
		'[attr.data-disabled]': '_switch.marks().disabled',
		'[attr.data-readonly]': '_switch.marks().readonly',
		'[attr.data-required]': '_switch.marks().required',
		'[attr.data-touched]': '_switch.marks().touched',
		'[attr.data-dirty]': '_switch.marks().dirty',
		'[attr.data-filled]': '_switch.marks().filled',
		'[attr.data-focused]': '_switch.marks().focused',
		'[attr.data-focus-visible]': '_switch.marks().focusVisible',
		'[attr.data-invalid]': '_switch.marks().invalid',
		'[attr.data-matches-spartan-invalid]': '_switch.marks().spartanInvalid',
	},
})
export class BrnSwitchPart {
	protected readonly _switch = injectBrnSwitch('BrnSwitchPart');
}
