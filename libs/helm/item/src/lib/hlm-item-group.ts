import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmItemGroup],hlm-item-group',
	exportAs: 'hlmItemGroup',
	host: { 'data-slot': 'item-group' },
})
export class HlmItemGroup {
	constructor() {
		classes('spartan-item-group group/item-group flex w-full flex-col');
	}
}
