import { Directive, forwardRef } from '@angular/core';
import { BrnDialog, provideBrnDialogDefaultOptions } from '@spartan-ng/brain/dialog';
import { BrnDrawer } from '@spartan-ng/brain/drawer';
import { HlmDrawerOverlay } from './hlm-drawer-overlay';

@Directive({
	selector: 'hlm-drawer,[hlmDrawer]',
	exportAs: 'hlmDrawer',
	providers: [
		{
			provide: BrnDialog,
			useExisting: forwardRef(() => HlmDrawer),
		},
		{
			provide: BrnDrawer,
			useExisting: forwardRef(() => HlmDrawer),
		},
		provideBrnDialogDefaultOptions({
			// add custom options here
		}),
	],
	hostDirectives: [HlmDrawerOverlay],
})
export class HlmDrawer extends BrnDrawer {}
