import { Directive } from '@angular/core';
import { BrnDialog, BrnDialogTrigger, provideBrnDialogBackdrop } from '@spartan-ng/brain/dialog-next';
import { BrnPopoverPortal, provideBrnPopoverFamily } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmDialog],hlm-dialog',
	exportAs: 'hlmDialog',
	providers: [provideBrnDialogBackdrop('spartan-dialog-overlay fixed inset-0 isolate z-50')],
	hostDirectives: [
		{
			directive: BrnDialog,
			inputs: ['disablePointerDismissal', 'closeOnEscape', 'initialFocus', 'dialogRole', 'triggerRemoved'],
		},
	],
})
export class HlmDialog {}

@Directive({
	selector: '[hlmDialogTrigger]',
	exportAs: 'hlmDialogTrigger',
	hostDirectives: [BrnDialogTrigger],
	host: { 'data-slot': 'dialog-trigger' },
})
export class HlmDialogTrigger {}

@Directive({
	selector: '[hlmDialogPortal]',
	exportAs: 'hlmDialogPortal',
	providers: [provideBrnPopoverFamily('brnDialog')],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmDialogPortalContext',
				'brnPopoverPortalHandle: hlmDialogPortalHandle',
				'brnPopoverPortalContainer: hlmDialogPortalContainer',
			],
		},
	],
})
export class HlmDialogPortal {}
