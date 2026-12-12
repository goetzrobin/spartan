import { Directive, booleanAttribute, inject, input } from '@angular/core';
import { BrnMenuState } from '@spartan-ng/brain/menu-next';
import {
	BRN_POPOVER_MODAL,
	BrnPopover,
	injectBrnPopover,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnContextMenu],brn-context-menu',
	exportAs: 'brnContextMenu',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		BrnMenuState,
		{ provide: BRN_POPOVER_MODAL, useValue: true },
	],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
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
export class BrnContextMenu {
	public readonly loopFocus = input<boolean, unknown>(true, { transform: booleanAttribute });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: booleanAttribute });
	public readonly skipDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _popover = inject(BrnPopover);
	private readonly _state = inject(BrnMenuState, { self: true });
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		this._state.configure({
			loopFocus: this.loopFocus,
			highlightItemOnHover: this.highlightItemOnHover,
			orientation: () => 'vertical',
			disabled: () => false,
		});
		this._state.skipDisabledFrom(this.skipDisabled);
		injectBrnPopover(
			{ side: () => 'bottom', align: () => 'start', sideOffset: () => -5, alignOffset: () => 2 },
			{ name: 'brnContextMenu' },
		);
	}
}
