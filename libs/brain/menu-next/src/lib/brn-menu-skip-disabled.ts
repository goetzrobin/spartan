import { Directive, booleanAttribute, inject, input } from '@angular/core';
import { BrnMenuState } from './brn-menu-state';

@Directive({
	selector: '[brnMenuSkipDisabled]',
	exportAs: 'brnMenuSkipDisabled',
})
export class BrnMenuSkipDisabled {
	public readonly skipDisabled = input<boolean, unknown>(true, {
		alias: 'brnMenuSkipDisabled',
		transform: (value: unknown) => value === '' || booleanAttribute(value),
	});

	constructor() {
		inject(BrnMenuState, { self: true }).skipDisabledFrom(this.skipDisabled);
	}
}
