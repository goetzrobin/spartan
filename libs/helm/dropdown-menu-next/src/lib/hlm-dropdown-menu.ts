import { Directive } from '@angular/core';
import { BrnMenu, BrnSubmenu } from '@spartan-ng/brain/menu-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmDropdownMenu]',
	exportAs: 'hlmDropdownMenu',
	hostDirectives: [
		{ directive: BrnMenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'skipDisabled', 'disabled'] },
	],
})
export class HlmDropdownMenu {
	public readonly menu = injectBrnPopover({ align: () => 'start', sideOffset: () => 4 }, { name: 'HlmDropdownMenu' });
}

@Directive({
	selector: '[hlmDropdownMenuSub]',
	exportAs: 'hlmDropdownMenuSub',
	hostDirectives: [
		{ directive: BrnSubmenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'closeParentOnEsc'] },
	],
})
export class HlmDropdownMenuSub {
	public readonly menu = injectBrnPopover({ alignOffset: () => -4 }, { name: 'HlmDropdownMenuSub' });
}
