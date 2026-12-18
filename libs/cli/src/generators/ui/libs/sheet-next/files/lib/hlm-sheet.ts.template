import { Directive } from '@angular/core';
import { BrnPopoverPortal, provideBrnPopoverFamily } from '@spartan-ng/brain/popover-next';
import { BrnSheet, BrnSheetTrigger, provideBrnSheetBackdrop } from '@spartan-ng/brain/sheet-next';

@Directive({
	selector: '[hlmSheet],hlm-sheet',
	exportAs: 'hlmSheet',
	providers: [provideBrnSheetBackdrop('spartan-sheet-overlay fixed inset-0 isolate z-50')],
	hostDirectives: [BrnSheet],
})
export class HlmSheet {}

@Directive({
	selector: '[hlmSheetTrigger]',
	exportAs: 'hlmSheetTrigger',
	hostDirectives: [BrnSheetTrigger],
	host: { 'data-slot': 'sheet-trigger' },
})
export class HlmSheetTrigger {}

@Directive({
	selector: '[hlmSheetPortal]',
	exportAs: 'hlmSheetPortal',
	providers: [provideBrnPopoverFamily('brnSheet')],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmSheetPortalContext',
				'brnPopoverPortalHandle: hlmSheetPortalHandle',
				'brnPopoverPortalContainer: hlmSheetPortalContainer',
			],
		},
	],
})
export class HlmSheetPortal {}
