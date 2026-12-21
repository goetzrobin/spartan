import {
	Directive,
	ElementRef,
	HostAttributeToken,
	type OnDestroy,
	type Provider,
	computed,
	inject,
	input,
} from '@angular/core';
import {
	BRN_POPOVER_PORTAL_OWNER,
	type BrnInitialFocus,
	BrnPopover,
	BrnPopoverArrow,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	type BrnPortalOwnerRole,
	brnPopoverInstant,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { brnMenuControlIn } from './brn-menu-item';
import { BRN_MENU_KEY_RELAY, BRN_MENU_PARENT, BrnMenuStore } from './brn-menu-store';
import { brnMenuTextEntryFocused } from './model/brn-menu-hover';
import { brnMenuKeyAction } from './model/brn-menu-navigation';
import { brnIsTypeaheadKey } from './model/brn-menu-typeahead';

@Directive({
	selector: '[brnMenuPopup]',
	exportAs: 'brnMenuPopup',
	providers: [provideBrnPopoverFamily('brnMenu')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		role: 'menu',
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.dir]': '_menu.direction()',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-orientation]': '_menu.orientation() === "horizontal" ? "horizontal" : null',
		'[attr.data-orientation]': '_menu.orientation()',
		'[attr.data-nested]': '_menu.parent === null ? null : ""',
		'[attr.data-instant]': '_instant()',
		'(keydown)': 'onKeyDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnMenuPopup implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly initialFocus = input<BrnInitialFocus | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());

	protected readonly _menu = inject(BrnMenuStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _relay = inject(BRN_MENU_KEY_RELAY, { optional: true });
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _rule = injectBrnPopoverInstantRule();
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));
	private readonly _unregister = this._popover.parts.registerContent(this._element, {
		id: this.id,
		instant: this._instant,
		positionerClass: this.positionerClass,
	});

	private readonly _ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
	private readonly _ownLabelledBy = inject(new HostAttributeToken('aria-labelledby'), { optional: true });

	protected readonly _labelledBy = computed(() => {
		if (this._ownLabelledBy !== null) return this._ownLabelledBy;
		if (this._ownLabel !== null) return null;
		const state = this._popover.api.state();
		return state.kind === 'open' ? state.owner.trigger : null;
	});

	constructor() {
		this._popover.behavior.use({
			initialFocus: () => this.initialFocus() ?? (this._menu.parent === null ? this._element : false),
		});
		this._menu.send({ type: 'popup-mounted', direction: this._menu.mountedDirection() });
	}

	ngOnDestroy(): void {
		this._unregister();
		this._menu.send({ type: 'popup-unmounted' });
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		const parent = this._menu.parent;
		if (parent === null) {
			this._popover.hover.popupEntered();
			return;
		}
		parent.send({ type: 'submenu-pointer-entered', item: parent.itemOpening(this._menu) });
	}

	protected onPointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch' || !this._menu.graceActive()) return;
		if (this._menu.itemAt(event.target) !== null) return;
		this._menu.send({
			type: 'popup-pointer-moved',
			point: { x: event.clientX, y: event.clientY },
			rows: this._menu.items().map((item) => item.element.getBoundingClientRect()),
		});
	}

	protected onPointerLeave(event: PointerEvent): void {
		this._menu.send({ type: 'popup-pointer-left' }, event);
		if (this._menu.parent !== null || event.pointerType === 'touch') return;
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(this._popover.hover.owner()), event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		if (event.key === 'Tab') {
			event.preventDefault();
			this._popover.send({ type: 'popup-tab', backward: event.shiftKey });
			return;
		}
		if (this._menu.disabled()) return;
		const action = brnMenuKeyAction(event.key, false, {
			orientation: this._menu.orientation(),
			parentOrientation: this._menu.parent?.orientation() ?? null,
			rtl: this._menu.direction() === 'rtl',
		});
		if (action === null) {
			if (this._type(event)) return;
			if (this._relay?.(event) === 'close') this._popover.send({ type: 'close-press', reason: 'close-press' }, event);
			return;
		}
		event.preventDefault();
		if (action === 'close-submenu') this._popover.send({ type: 'close-press', reason: 'list-navigation' }, event);
		else if (action !== 'open-submenu') {
			this._menu.send({ type: 'key-moved', move: action, entries: this._menu.entries() }, event);
		}
	}

	private _type(event: KeyboardEvent): boolean {
		if (brnMenuTextEntryFocused(brnMenuControlIn(this._element, event.target))) return false;
		const key = {
			key: event.key,
			ctrlKey: event.ctrlKey,
			metaKey: event.metaKey,
			altKey: event.altKey,
			altGraph: event.getModifierState('AltGraph'),
		};
		if (!brnIsTypeaheadKey(key) || (event.key === ' ' && !this._menu.isTyping(event.timeStamp))) return false;
		event.preventDefault();
		this._menu.send({ type: 'typed', key: event.key, at: event.timeStamp, entries: this._menu.entries() }, event);
		return true;
	}
}

function brnMenuPortalOwner(): BrnPortalOwnerRole {
	if (inject(BRN_MENU_PARENT) !== null) return 'group';
	return inject(BRN_POPOVER_PORTAL_OWNER, { skipSelf: true });
}

export function provideBrnMenuPortalOwner(): Provider {
	return { provide: BRN_POPOVER_PORTAL_OWNER, useFactory: brnMenuPortalOwner };
}

@Directive({
	selector: '[brnMenuPortal]',
	exportAs: 'brnMenuPortal',
	providers: [provideBrnMenuPortalOwner()],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: ['brnPopoverPortalContext: brnMenuPortalContext', 'brnPopoverPortalContainer: brnMenuPortalContainer'],
		},
	],
})
export class BrnMenuPortal {}

@Directive({
	selector: '[brnMenuArrow]',
	exportAs: 'brnMenuArrow',
	hostDirectives: [BrnPopoverArrow],
})
export class BrnMenuArrow {}
