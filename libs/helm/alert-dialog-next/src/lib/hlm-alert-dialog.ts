import { Directive, input } from '@angular/core';
import {
	BrnAlertDialog,
	BrnAlertDialogPopup,
	BrnAlertDialogTrigger,
	provideBrnAlertDialogBackdrop,
} from '@spartan-ng/brain/alert-dialog-next';
import { BrnPopoverPortal, provideBrnPopoverFamily } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAlertDialog],hlm-alert-dialog',
	exportAs: 'hlmAlertDialog',
	providers: [provideBrnAlertDialogBackdrop('spartan-alert-dialog-overlay fixed inset-0 isolate z-50')],
	hostDirectives: [{ directive: BrnAlertDialog, inputs: ['initialFocus'] }],
})
export class HlmAlertDialog {}

@Directive({
	selector: '[hlmAlertDialogTrigger]',
	exportAs: 'hlmAlertDialogTrigger',
	hostDirectives: [BrnAlertDialogTrigger],
	host: { 'data-slot': 'alert-dialog-trigger' },
})
export class HlmAlertDialogTrigger {}

@Directive({
	selector: '[hlmAlertDialogPortal]',
	exportAs: 'hlmAlertDialogPortal',
	providers: [provideBrnPopoverFamily('brnAlertDialog')],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmAlertDialogPortalContext',
				'brnPopoverPortalHandle: hlmAlertDialogPortalHandle',
				'brnPopoverPortalContainer: hlmAlertDialogPortalContainer',
			],
		},
	],
})
export class HlmAlertDialogPortal {}

@Directive({
	selector: '[hlmAlertDialogContent],hlm-alert-dialog-content',
	exportAs: 'hlmAlertDialogContent',
	hostDirectives: [BrnAlertDialogPopup],
	host: {
		'data-slot': 'alert-dialog-content',
		'[attr.data-size]': 'size()',
	},
})
export class HlmAlertDialogContent {
	public readonly size = input<'sm' | 'default'>('default');

	constructor() {
		classes(
			() =>
				'spartan-alert-dialog-content group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 outline-none',
		);
	}
}
