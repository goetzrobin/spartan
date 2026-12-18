import { Directive } from '@angular/core';
import { BrnMenu, BrnSubmenu } from '@spartan-ng/brain/menu-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { provideHlmDropdownMenuConfigLayer, provideHlmDropdownMenuSubConfigLayer } from './hlm-dropdown-menu.token';

@Directive({
	selector: '[hlmDropdownMenu]',
	exportAs: 'hlmDropdownMenu',
	providers: [provideHlmDropdownMenuConfigLayer()],
	hostDirectives: [
		{ directive: BrnMenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'skipDisabled', 'disabled'] },
	],
})
export class HlmDropdownMenu {
	public readonly menu = injectBrnPopover();
}

@Directive({
	selector: '[hlmDropdownMenuSub]',
	exportAs: 'hlmDropdownMenuSub',
	providers: [provideHlmDropdownMenuSubConfigLayer()],
	hostDirectives: [
		{ directive: BrnSubmenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'closeParentOnEsc'] },
	],
})
export class HlmDropdownMenuSub {
	public readonly menu = injectBrnPopover();
}
