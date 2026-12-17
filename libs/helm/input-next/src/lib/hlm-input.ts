import { Directive, inject } from '@angular/core';
import { BrnInput } from '@spartan-ng/brain/input-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmInput]',
	exportAs: 'hlmInput',
	hostDirectives: [BrnInput],
	host: { 'data-slot': 'input' },
})
export class HlmInput {
	private readonly _input = inject(BrnInput, { self: true });

	public readonly control = this._input.control;
	public readonly controlId = this._input.controlId;
	public readonly labelableId = this._input.labelableId;
	public readonly invalid = this._input.invalid;
	public readonly disabled = this._input.disabled;

	constructor() {
		classes(
			() =>
				'spartan-input file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
		);
	}
}
