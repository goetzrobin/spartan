import { Directive, inject } from '@angular/core';
import { BrnTextarea } from '@spartan-ng/brain/textarea-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmTextarea]',
	exportAs: 'hlmTextarea',
	hostDirectives: [BrnTextarea],
	host: { 'data-slot': 'textarea' },
})
export class HlmTextarea {
	private readonly _textarea = inject(BrnTextarea, { self: true });
	public readonly control = this._textarea.control;
	public readonly controlId = this._textarea.controlId;
	public readonly labelableId = this._textarea.labelableId;
	public readonly invalid = this._textarea.invalid;
	public readonly disabled = this._textarea.disabled;

	constructor() {
		classes(
			() =>
				'spartan-textarea placeholder:text-muted-foreground flex field-sizing-content min-h-16 w-full outline-none disabled:cursor-not-allowed disabled:opacity-50',
		);
	}
}
