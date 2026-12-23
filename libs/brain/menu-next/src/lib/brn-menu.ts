import {
	DestroyRef,
	Directive,
	Injector,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	forwardRef,
	inject,
	input,
	output,
} from '@angular/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import {
	BRN_POPOVER_HANDLE_SOURCE,
	BRN_POPOVER_MODAL,
	BRN_POPOVER_PARENT,
	BrnPopover,
	injectBrnPopoverWithPosition,
	provideBrnPopoverInstantRule,
	provideBrnPopoverPortalOwner,
} from '@spartan-ng/brain/popover-next';
import type { BrnMenuHandle } from './brn-menu-handle';
import {
	BRN_MENU_HIGHLIGHT_REPORTER,
	type BrnMenuHighlightDetails,
	type BrnMenuHighlightReporter,
	type BrnMenuOptions,
	BrnMenuStore,
	provideBrnMenuStore,
	provideBrnSubmenuStore,
} from './brn-menu-store';
import type { BrnMenuOrientation } from './model/brn-menu-navigation';

function orientationInput(value: unknown): BrnMenuOrientation {
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(
		`BrnMenu: orientation must be one of vertical, horizontal, got "${String(value)}". ` +
			'The menu moves focus along one of these axes. ' +
			'Fix: set `orientation` to `vertical` or `horizontal`.',
	);
}

const SUBMENU_OUTSIDE_MENU =
	'BrnMenu: brnSubmenu must be placed inside the popup of a menu. ' +
	'A submenu opens from an item of its parent menu. ' +
	'Fix: move `brnSubmenu` into the popup of a `brnMenu`.';

function brnMenuOptions(): BrnMenuOptions {
	const menu = inject(BrnMenu);
	return {
		loopFocus: menu.loopFocus,
		orientation: menu.orientation,
		highlightItemOnHover: menu.highlightItemOnHover,
		disabled: menu.disabled,
		skipDisabled: menu.skipDisabled,
	};
}

const HANDLE_CHANGED =
	"BrnMenu: a menu's handle cannot change once it is set. " +
	'The handle stays bound to the menu it was first given to. ' +
	'Fix: set `handle` once, and render a new menu for another handle.';

function brnMenuHandleSource(): () => BrnMenuHandle['popover'] | undefined {
	const injector = inject(Injector);
	return () => injector.get(BrnMenu).handle()?.popover;
}

function brnSubmenuParent(): BrnMenuStore {
	const parent = inject(BrnMenuStore, { skipSelf: true, optional: true });
	if (parent === null) throw new Error(SUBMENU_OUTSIDE_MENU);
	return parent;
}

function brnSubmenuOptions(): BrnMenuOptions {
	const submenu = inject(BrnSubmenu);
	const parent = brnSubmenuParent();
	return {
		loopFocus: submenu.loopFocus,
		orientation: submenu.orientation,
		highlightItemOnHover: submenu.highlightItemOnHover,
		disabled: () => parent.disabled(),
		skipDisabled: () => parent.skipsDisabled(),
	};
}

function brnSubmenuParentPopover(): BrnPopover {
	return brnSubmenuParent().popover;
}

@Directive({
	selector: '[brnMenu],brn-menu',
	exportAs: 'brnMenu',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		provideBrnPopoverPortalOwner('plain'),
		provideBrnMenuStore(brnMenuOptions),
		{ provide: BRN_POPOVER_MODAL, useValue: true },
		{ provide: BRN_POPOVER_HANDLE_SOURCE, useFactory: brnMenuHandleSource },
		{ provide: BRN_MENU_HIGHLIGHT_REPORTER, useExisting: forwardRef(() => BrnMenu) },
	],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'triggerId',
				'defaultTriggerId',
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
export class BrnMenu implements OnChanges, OnInit, BrnMenuHighlightReporter {
	public readonly handle = input<BrnMenuHandle | undefined>(undefined);
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly orientation = input<BrnMenuOrientation, unknown>('vertical', { transform: orientationInput });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly skipDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	/**
	 * Emits when the highlighted item of this menu changes, as Base UI's `onItemHighlighted`. The
	 * highlight follows the item element, so in an `@for` list it follows the track key.
	 */
	public readonly itemHighlighted = output<BrnMenuHighlightDetails>();

	private readonly _popover = inject(BrnPopover);
	private readonly _injector = inject(Injector);
	private readonly _destroyRef = inject(DestroyRef);
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
	public readonly payload = computed(() => this._popover.owner().payload());

	ngOnChanges(changes: SimpleChanges<BrnMenu>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) throw new Error(HANDLE_CHANGED);
		if (changes.disabled === undefined || changes.disabled.firstChange) return;
		const store = this._injector.get(BrnMenuStore);
		if (store.filter !== null) store.send({ type: 'items-changed' });
	}

	ngOnInit(): void {
		const handle = this.handle();
		if (handle !== undefined) this._destroyRef.onDestroy(handle.attach(this._injector.get(BrnMenuStore)));
	}

	public reportHighlight(details: BrnMenuHighlightDetails): void {
		this.itemHighlighted.emit(details);
	}
}

@Directive({
	selector: '[brnSubmenu],brn-submenu',
	exportAs: 'brnSubmenu',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		provideBrnSubmenuStore(brnSubmenuOptions),
		{ provide: BRN_POPOVER_PARENT, useFactory: brnSubmenuParentPopover },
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
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		const parent = brnSubmenuParentPopover();
		this._popover.behavior.add({
			bubbles: () => ({ escapeKey: this.closeParentOnEsc(), itemPress: true, popupTab: true }),
			initialEntry: () => (parent.startingStyle() ? 'with-parent' : 'still'),
			inheritedInstant: () => parent.instant(),
			finalFocus: () => ({ kind: 'trigger', when: 'lost', blockedBy: [] }),
		});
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
	}
}
