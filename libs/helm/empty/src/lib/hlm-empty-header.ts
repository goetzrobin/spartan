import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmEmptyHeader],hlm-empty-header',
	exportAs: 'hlmEmptyHeader',
	host: { 'data-slot': 'empty-header' },
})
export class HlmEmptyHeader {
	constructor() {
		classes('spartan-empty-header flex max-w-sm flex-col items-center');
	}
}
