import { Directive, forwardRef } from '@angular/core';
import { BrnDialog, provideBrnDialogDefaultOptions } from '@spartan-ng/brain/dialog';
import { HlmDialogOverlay } from './hlm-dialog-overlay';

@Directive({
	selector: 'hlm-dialog,[hlmDialog]',
	exportAs: 'hlmDialog',
	providers: [
		{
			provide: BrnDialog,
			useExisting: forwardRef(() => HlmDialog),
		},
		provideBrnDialogDefaultOptions({
			// add custom options here
		}),
	],
	hostDirectives: [HlmDialogOverlay],
})
export class HlmDialog extends BrnDialog {}
