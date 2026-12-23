import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'ul[hlmSidebarMenuSub]',
	exportAs: 'hlmSidebarMenuSub',
	host: {
		'data-slot': 'sidebar-menu-sub',
		'data-sidebar': 'menu-sub',
	},
})
export class HlmSidebarMenuSub {
	constructor() {
		classes('spartan-sidebar-menu-sub flex min-w-0 flex-col');
	}
}
