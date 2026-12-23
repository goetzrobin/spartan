import { Directive } from '@angular/core';
import { BrnAlertDialogDescription } from '@spartan-ng/brain/alert-dialog';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAlertDialogDescription]',
	exportAs: 'hlmAlertDialogDescription',
	hostDirectives: [BrnAlertDialogDescription],
	host: { 'data-slot': 'alert-dialog-description' },
})
export class HlmAlertDialogDescription {
	constructor() {
		classes('spartan-alert-dialog-description');
	}
}
