import { Directive } from '@angular/core';
import { BrnContextMenu } from '@spartan-ng/brain/context-menu-next';
import { BrnSubmenu } from '@spartan-ng/brain/menu-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { provideHlmContextMenuConfigLayer, provideHlmContextMenuSubConfigLayer } from './hlm-context-menu.token';

@Directive({
	selector: '[hlmContextMenu]',
	exportAs: 'hlmContextMenu',
	providers: [provideHlmContextMenuConfigLayer()],
	hostDirectives: [
		{
			directive: BrnContextMenu,
			inputs: ['loopFocus', 'highlightItemOnHover', 'skipDisabled', 'pointerInitialFocus'],
		},
	],
})
export class HlmContextMenu {}

@Directive({
	selector: '[hlmContextMenuSub]',
	exportAs: 'hlmContextMenuSub',
	providers: [provideHlmContextMenuSubConfigLayer()],
	hostDirectives: [
		{ directive: BrnSubmenu, inputs: ['loopFocus', 'orientation', 'highlightItemOnHover', 'closeParentOnEsc'] },
	],
})
export class HlmContextMenuSub {
	public readonly menu = injectBrnPopover();
}
