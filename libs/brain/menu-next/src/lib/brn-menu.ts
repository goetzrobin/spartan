import { DestroyRef, Directive, booleanAttribute, inject, input } from '@angular/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import {
	BRN_POPOVER_MODAL,
	BrnPopover,
	injectBrnPopoverWithPosition,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';
import { BrnMenuState } from './brn-menu-state';
import type { BrnMenuOrientation } from './model/brn-menu-navigation';

function closeChildrenWhenClosed(state: BrnMenuState): void {
	state.popover.behavior.use({
		announces: () => true,
		announced: (announcement) => {
			if (announcement.type === 'announce-closed') state.closeChildren();
		},
	});
}

function orientationInput(value: unknown): BrnMenuOrientation {
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(
		`BrnMenu: orientation must be one of vertical, horizontal, got "${String(value)}". ` +
			'The menu moves focus along one of these axes. ' +
			'Fix: set `orientation` to `vertical` or `horizontal`.',
	);
}

@Directive({
	selector: '[brnMenu],brn-menu',
	exportAs: 'brnMenu',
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
				'defaultOpen',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'sideCollision',
				'alignCollision',
				'fallbackAxisSide',
				'modal',
				'keepMounted',
				'finalFocus',
				'anchor',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnMenu {
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly orientation = input<BrnMenuOrientation, unknown>('vertical', { transform: orientationInput });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly skipDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _popover = inject(BrnPopover);
	private readonly _state = inject(BrnMenuState, { self: true });
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		this._state.configure({
			loopFocus: this.loopFocus,
			orientation: this.orientation,
			highlightItemOnHover: this.highlightItemOnHover,
			disabled: this.disabled,
		});
		this._state.skipDisabledFrom(this.skipDisabled);
		this._popover.behavior.use({ initialFocus: () => this._state.content() ?? true });
		closeChildrenWhenClosed(this._state);
	}
}

@Directive({
	selector: '[brnSubmenu],brn-submenu',
	exportAs: 'brnSubmenu',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		BrnMenuState,
		{ provide: BRN_POPOVER_MODAL, useValue: false },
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
				'sideCollision',
				'alignCollision',
				'fallbackAxisSide',
				'keepMounted',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnSubmenu {
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly orientation = input<BrnMenuOrientation, unknown>('vertical', { transform: orientationInput });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly closeParentOnEsc = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _popover = inject(BrnPopover);
	private readonly _state = inject(BrnMenuState, { self: true });
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		const parent = inject(BrnMenuState, { skipSelf: true, optional: true });
		if (parent === null) {
			throw new Error(
				'BrnMenu: brnSubmenu must be placed inside the popup of a menu. ' +
					'A submenu opens from an item of its parent menu. ' +
					'Fix: move `brnSubmenu` into the popup of a `brnMenu`.',
			);
		}
		this._state.configure({
			loopFocus: this.loopFocus,
			orientation: this.orientation,
			highlightItemOnHover: this.highlightItemOnHover,
			disabled: () => parent.disabled(),
		});
		inject(DestroyRef).onDestroy(this._state.attach(parent));
		this._popover.behavior.use({
			initialEntry: () => (parent.popover.startingStyle() ? 'with-parent' : 'still'),
			initialFocus: () => this._state.content() ?? true,
		});
		closeChildrenWhenClosed(this._state);
		injectBrnPopoverWithPosition(
			{
				side: () => 'inline-end',
				align: () => 'start',
				sideOffset: () => 0,
				alignOffset: () => 0,
				fallbackAxisSide: () => 'end',
			},
			'brnSubmenu',
		);
		this._popover.openChangeDetails.subscribe((change) => {
			if (change.open || change.reason !== 'escape-key' || !this.closeParentOnEsc()) return;
			queueMicrotask(() => {
				parent.popover.send({ type: 'escape-key' });
			});
		});
	}
}
