import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAlertTitle]',
	exportAs: 'hlmAlertTitle',
	host: {
		'data-slot': 'alert-title',
	},
})
export class HlmAlertTitle {
	constructor() {
		classes('spartan-alert-title [&_a]:hover:text-foreground [&_a]:underline [&_a]:underline-offset-3');
	}
}
