import { Directive } from '@angular/core';
import { BrnSubmenu } from '@spartan-ng/brain/menu-next';
import { BrnMenubar, BrnMenubarMenu } from '@spartan-ng/brain/menubar-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmMenubarConfigLayer, provideHlmMenubarSubConfigLayer } from './hlm-menubar.token';

@Directive({
	selector: '[hlmMenubar],hlm-menubar',
	exportAs: 'hlmMenubar',
	hostDirectives: [{ directive: BrnMenubar, inputs: ['orientation', 'loopFocus', 'disabled'] }],
	host: { 'data-slot': 'menubar' },
})
export class HlmMenubar {
	constructor() {
		classes(() => 'spartan-menubar flex items-center');
	}
}

@Directive({
	selector: '[hlmMenubarMenu]',
	exportAs: 'hlmMenubarMenu',
	providers: [provideHlmMenubarConfigLayer()],
	hostDirectives: [{ directive: BrnMenubarMenu, inputs: ['loopFocus', 'highlightItemOnHover', 'skipDisabled'] }],
})
export class HlmMenubarMenu {
	public readonly menu = injectBrnPopover();
}

@Directive({
	selector: '[hlmMenubarSub]',
	exportAs: 'hlmMenubarSub',
	providers: [provideHlmMenubarSubConfigLayer()],
	hostDirectives: [
		{ directive: BrnSubmenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'closeParentOnEsc'] },
	],
})
export class HlmMenubarSub {
	public readonly menu = injectBrnPopover();
}
