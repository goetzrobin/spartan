import { Directive } from '@angular/core';
import { BrnContextMenu } from '@spartan-ng/brain/context-menu-next';
import { BrnSubmenu } from '@spartan-ng/brain/menu-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmContextMenu],hlm-context-menu',
	exportAs: 'hlmContextMenu',
	hostDirectives: [{ directive: BrnContextMenu, inputs: ['loopFocus', 'highlightItemOnHover'] }],
	host: { 'data-slot': 'context-menu' },
})
export class HlmContextMenu {}

@Directive({
	selector: '[hlmContextMenuSub]',
	exportAs: 'hlmContextMenuSub',
	hostDirectives: [
		{ directive: BrnSubmenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'closeParentOnEsc'] },
	],
})
export class HlmContextMenuSub {
	public readonly menu = injectBrnPopover({ alignOffset: () => -4 }, { name: 'HlmContextMenuSub' });
}
