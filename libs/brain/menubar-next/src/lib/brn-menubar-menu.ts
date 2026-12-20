import { DestroyRef, Directive, booleanAttribute, inject, input } from '@angular/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import {
	BRN_MENU_KEY_RELAY,
	type BrnMenuKeyRelay,
	type BrnMenuOptions,
	BrnMenuStore,
	provideBrnMenuStore,
} from '@spartan-ng/brain/menu-next';
import {
	BRN_POPOVER_MODAL,
	BrnPopover,
	injectBrnPopoverWithPosition,
	provideBrnPopoverConfigLayer,
	provideBrnPopoverInstantRule,
	provideBrnPopoverPortalOwner,
} from '@spartan-ng/brain/popover-next';
import { BrnMenubar } from './brn-menubar';

function brnMenubarMenuOptions(): BrnMenuOptions {
	const menu = inject(BrnMenubarMenu);
	const menubar = inject(BrnMenubar, { optional: true });
	return {
		loopFocus: menu.loopFocus,
		highlightItemOnHover: menu.highlightItemOnHover,
		orientation: () => 'vertical',
		disabled: () => menubar?.disabled() ?? false,
		skipDisabled: menu.skipDisabled,
	};
}

function brnMenubarKeyRelay(): BrnMenuKeyRelay {
	const menubar = inject(BrnMenubar);
	const menu = inject(BrnMenuStore);
	return (event) => menubar.menuKey(menu, event);
}

@Directive({
	selector: '[brnMenubarMenu],brn-menubar-menu',
	exportAs: 'brnMenubarMenu',
	providers: [
		provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: { align: 'start' } })),
		provideBrnPopoverInstantRule('menubar-popup'),
		provideBrnPopoverPortalOwner('group'),
		provideBrnMenuStore(brnMenubarMenuOptions),
		{ provide: BRN_MENU_KEY_RELAY, useFactory: brnMenubarKeyRelay },
		{ provide: BRN_POPOVER_MODAL, useValue: true },
	],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'modal',
				'keepMounted',
				'finalFocus',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnMenubarMenu {
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly skipDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _popover = inject(BrnPopover);
	private readonly _menubar = inject(BrnMenubar, { optional: true });
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		const menubar = this._menubar;
		if (menubar === null)
			throw new Error(
				'BrnMenubar: brnMenubarMenu must be placed inside an element with brnMenubar. ' +
					'It reads its state from that element. ' +
					'Fix: wrap it in an element with `brnMenubar`.',
			);
		this._popover.parts.cutout.set(menubar.element);
		const membership = menubar.group.join(this._popover);
		this._popover.behavior.use({
			announces: () => true,
			announced: (announcement) => {
				membership.announced(announcement, menubar.cooldownOf(this._popover));
			},
		});
		inject(DestroyRef).onDestroy(() => {
			membership.leave();
		});
		injectBrnPopoverWithPosition(
			{ side: () => (menubar.orientation() === 'horizontal' ? 'bottom' : 'inline-end') },
			'brnMenubarMenu',
		);
	}
}
