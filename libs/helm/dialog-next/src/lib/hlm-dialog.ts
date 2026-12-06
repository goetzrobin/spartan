import { Directive } from '@angular/core';
import { BrnDialog, BrnDialogTrigger, provideBrnDialogBackdrop } from '@spartan-ng/brain/dialog-next';
import { BrnPopoverPortal } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmDialog],hlm-dialog',
	exportAs: 'hlmDialog',
	providers: [provideBrnDialogBackdrop('spartan-dialog-overlay fixed inset-0 isolate z-50')],
	hostDirectives: [
		{ directive: BrnDialog, inputs: ['disablePointerDismissal', 'closeOnEscape', 'initialFocus', 'dialogRole'] },
	],
	host: { 'data-slot': 'dialog' },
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
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: ['brnPopoverPortalContext: hlmDialogPortalContext', 'brnPopoverPortalHandle: hlmDialogPortalHandle'],
		},
	],
})
export class HlmDialogPortal {}
