import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmItemDescription],hlm-item-description',
	exportAs: 'hlmItemDescription',
	host: { 'data-slot': 'item-description' },
})
export class HlmItemDescription {
	constructor() {
		classes(
			'spartan-item-description [&>a:hover]:text-primary line-clamp-2 flex font-normal [&>a]:underline [&>a]:underline-offset-4',
		);
	}
}
