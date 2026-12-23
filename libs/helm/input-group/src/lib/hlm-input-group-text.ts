import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmInputGroupText],hlm-input-group-text',
	exportAs: 'hlmInputGroupText',
})
export class HlmInputGroupText {
	constructor() {
		classes('spartan-input-group-text flex items-center [&_ng-icon]:pointer-events-none');
	}
}
