import { Directive, inject } from '@angular/core';
import { BrnFieldControl } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmInput]',
	exportAs: 'hlmInput',
	hostDirectives: [
		{
			directive: BrnFieldControl,
			inputs: ['id', 'name', 'disabled', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'forceInvalid'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
	host: { 'data-slot': 'input' },
})
export class HlmInput {
	public readonly control = inject(BrnFieldControl, { self: true });
	public readonly controlId = this.control.controlId;
	public readonly labelableId = this.control.controlId;
	public readonly invalid = this.control.invalid;
	public readonly disabled = this.control.disabled;

	constructor() {
		classes(
			() =>
				'spartan-input file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
		);
	}
}
