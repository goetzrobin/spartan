import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmMessageGroup],hlm-message-group',
	exportAs: 'hlmMessageGroup',
	host: { 'data-slot': 'message-group' },
})
export class HlmMessageGroup {
	constructor() {
		classes('spartan-message-group flex min-w-0 flex-col');
	}
}
