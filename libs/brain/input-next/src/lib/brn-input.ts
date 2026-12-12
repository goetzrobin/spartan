import { Directive, inject } from '@angular/core';
import { BrnFieldControl } from '@spartan-ng/brain/field-next';

@Directive({
	selector: 'input[brnInput],textarea[brnInput]',
	exportAs: 'brnInput',
	hostDirectives: [
		{
			directive: BrnFieldControl,
			inputs: ['id', 'name', 'disabled', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'forceInvalid'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
})
export class BrnInput {
	public readonly control = inject(BrnFieldControl, { self: true });
	public readonly controlId = this.control.controlId;
	public readonly labelableId = this.control.controlId;
	public readonly invalid = this.control.invalid;
	public readonly disabled = this.control.disabled;
}
