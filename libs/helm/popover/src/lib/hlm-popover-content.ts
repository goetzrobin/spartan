import { Directive, inject } from '@angular/core';
import { BrnOverlayRef } from '@spartan-ng/brain/overlay';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmPopoverContent],hlm-popover-content',
	exportAs: 'hlmPopoverContent',
	host: {
		'data-slot': 'popover-content',
		'[attr.data-state]': 'state()',
	},
})
export class HlmPopoverContent {
	private readonly _overlayRef = inject(BrnOverlayRef);
	public state = this._overlayRef.state;

	constructor() {
		classes('spartan-popover-content relative flex w-72 flex-col outline-none');
	}
}
