import {
	DestroyRef,
	Directive,
	ElementRef,
	type OnDestroy,
	type Provider,
	afterNextRender,
	computed,
	inject,
	input,
	isDevMode,
} from '@angular/core';
import { brnCompositeRootReads } from '@spartan-ng/brain/composite-next';
import { brnFocusStaysInside } from '@spartan-ng/brain/core';
import {
	BRN_POPOVER_PORTAL_OWNER,
	type BrnInitialFocus,
	BrnOverlayTree,
	BrnPopover,
	BrnPopoverArrow,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	type BrnPortalOwnerRole,
	brnDecisionCloses,
	brnPopoverInstant,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { brnMenuFocusedElement, brnMenuPopupFocused, brnMenuPressFocuses } from './brn-menu-dom';
import { brnMenuComposing, brnMenuControlIn } from './brn-menu-item-dom';
import { injectBrnMenuLabelledBy } from './brn-menu-label';
import { BRN_MENU_KEY_RELAY, BRN_MENU_PARENT, BrnMenuStore } from './brn-menu-store';
import { brnMenuOpenedByHand } from './model/brn-menu-context';
import { brnMenuTextEntryFocused } from './model/brn-menu-hover';
import { type BrnMenuKeyAction, brnMenuCloses, brnMenuKeyAction } from './model/brn-menu-navigation';
import { brnIsTypeaheadKey } from './model/brn-menu-typeahead';

const BRN_MENU_FILTER_WITHOUT_INPUT =
	'BrnMenu: a menu with brnMenuFilterProvider opened without a brnMenuInput. ' +
	'Its items are filtered by what is typed there, and the input keeps the focus while they are highlighted. ' +
	'Fix: add `<input brnMenuInput>` to its popup, or remove `brnMenuFilterProvider`.';

@Directive({
	selector: '[brnMenuPopup]',
	exportAs: 'brnMenuPopup',
	providers: [provideBrnPopoverFamily('brnMenu')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		'[attr.role]': '_role()',
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.dir]': '_menu.direction()',
		'[attr.aria-labelledby]': '_role() === "presentation" ? null : _labelledBy()',
		'[attr.aria-orientation]': '_role() === "menu" && _menu.orientation() === "horizontal" ? "horizontal" : null',
		'[attr.data-orientation]': '_menu.orientation()',
		'[attr.data-nested]': '_menu.parent === null ? null : ""',
		'[attr.data-instant]': '_instant()',
		'(keydown)': 'onKeyDown($event)',
		'(focusin)': 'onFocusIn($event)',
		'(mousedown)': 'onMouseDown($event)',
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
	private readonly _tree = inject(BrnOverlayTree);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _rule = injectBrnPopoverInstantRule();
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));
	private readonly _unregister = this._popover.parts.registerContent(this._element, {
		id: this.id,
		instant: this._instant,
		positionerClass: this.positionerClass,
		initialFocus: this.initialFocus,
	});

	protected readonly _labelledBy = injectBrnMenuLabelledBy();
	private readonly _list = this._menu.list;
	protected readonly _role = computed(() => {
		if (this._menu.filter !== null) return 'dialog';
		return this._list() === null ? 'menu' : 'presentation';
	});

	constructor() {
		this._popover.behavior.add({
			initialFocus: () =>
				this._menu.filter === null
					? this._plainInitialFocus()
					: (input) => this._filterInitialFocus(brnMenuOpenedByHand(input)),
		});
		this._menu.send({ type: 'popup-mounted', direction: this._menu.mountedDirection() });
		this._readChangedText();
	}

	private _readChangedText(): void {
		if (this._menu.filter === null) return;
		const destroyRef = inject(DestroyRef);
		afterNextRender({
			read: () => {
				if (isDevMode() && this._menu.input() === null) console.warn(BRN_MENU_FILTER_WITHOUT_INPUT);
				const observer = new MutationObserver(() => {
					this._menu.send({ type: 'content-mutated' });
				});
				observer.observe(this._element, { characterData: true, childList: true, subtree: true });
				destroyRef.onDestroy(() => {
					observer.disconnect();
				});
			},
		});
	}

	private _plainInitialFocus(): HTMLElement | false {
		return this._menu.parent === null ? (this._list()?.element ?? this._element) : false;
	}

	private _filterInitialFocus(byHand: boolean): HTMLElement {
		return (byHand ? this._list()?.element : this._menu.input()?.element) ?? this._element;
	}

	ngOnDestroy(): void {
		this._unregister();
		this._menu.send({ type: 'popup-unmounted' });
	}

	protected onMouseDown(event: MouseEvent): void {
		if (this._menu.filter === null) return;
		const takesFocus = brnMenuPressFocuses(event.target);
		if (takesFocus === this._element || takesFocus === this._list()?.element) event.preventDefault();
	}

	protected onFocusIn(event: FocusEvent): void {
		const parent = this._menu.parent;
		const item = parent?.itemOpening(this._menu) ?? null;
		const plain = this._menu.filter === null;
		if (parent !== null && item !== null && plain && !brnFocusStaysInside(this._element, event)) {
			parent.send({ type: 'submenu-entered', item }, event);
		}
		if (event.target === this._element && this._menu.filter !== null) {
			this._menu.send({ type: 'focus-off-input', via: 'popup-focused' }, event);
		}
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
		if (event.pointerType === 'mouse' && this._focusIsElsewhere()) {
			this._menu.send({ type: 'focus-off-input', via: 'pointer-moved' }, event);
		}
		if (event.pointerType === 'touch' || !this._menu.graceActive()) return;
		if (this._menu.itemAt(event.target) !== null) return;
		this._menu.send({
			type: 'popup-pointer-moved',
			point: { x: event.clientX, y: event.clientY },
			rows: this._menu.items().map((item) => item.element.getBoundingClientRect()),
		});
	}

	private _focusIsElsewhere(): boolean {
		if (this._menu.filter === null || brnMenuPopupFocused(this._element)) return false;
		const focused = brnMenuFocusedElement(this._element.ownerDocument);
		return focused === null || !this._tree.within(this._element, focused);
	}

	protected onPointerLeave(event: PointerEvent): void {
		this._menu.send({ type: 'popup-pointer-left' }, event);
		if (this._menu.parent !== null || event.pointerType === 'touch') return;
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(this._popover.hover.owner()), event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (brnCompositeRootReads(event, this._element)) event.stopPropagation();
		if (event.defaultPrevented || brnMenuComposing(event)) return;
		if (event.key === 'Tab') {
			event.preventDefault();
			this._popover.send({ type: 'popup-tab', backward: event.shiftKey });
			return;
		}
		if (this._menu.disabled()) return;
		if (this._returnsToInput(event)) {
			event.stopPropagation();
			this._menu.send({ type: 'focus-off-input', via: 'close-key' }, event);
			return;
		}
		const action = this._keyAction(event);
		if (action === null) {
			if (this._type(event)) return;
			if (this._relay?.(event) === 'close') this._popover.send({ type: 'close-press', reason: 'close-press' }, event);
			return;
		}
		event.preventDefault();
		this._listKeyed(action, event);
	}

	public listKeyPressed(event: KeyboardEvent): void {
		if (this._menu.disabled()) return;
		const action = this._keyAction(event);
		if (action !== null) this._listKeyed(action, event);
	}

	private _keyAction(event: KeyboardEvent): BrnMenuKeyAction | null {
		return brnMenuKeyAction(event.key, false, {
			orientation: this._menu.orientation(),
			parentOrientation: this._menu.parent?.orientation() ?? null,
			rtl: this._menu.direction() === 'rtl',
		});
	}

	private _listKeyed(action: BrnMenuKeyAction, event: KeyboardEvent): void {
		if (action === 'close-submenu') this._closeSubmenu(event);
		else if (action !== 'open-submenu') {
			this._menu.send({ type: 'key-moved', move: action, entries: this._menu.entries() }, event);
		}
	}

	private _closeSubmenu(event: KeyboardEvent): void {
		const decision = this._popover.send({ type: 'close-press', reason: 'list-navigation' }, event);
		const parent = this._menu.parent;
		const item = parent?.itemOpening(this._menu) ?? null;
		if (parent === null || item === null || !brnDecisionCloses(decision)) return;
		const focus = brnMenuPopupFocused(this._element) ? 'inside' : 'outside';
		parent.send({ type: 'submenu-key-closed', item, key: event.key, focus, entries: parent.entries() }, event);
	}

	private _returnsToInput(event: KeyboardEvent): boolean {
		const input = this._menu.input();
		if (input === null || this._menu.inputHeld()) return false;
		if (brnMenuTextEntryFocused(brnMenuControlIn(this._element, event.target))) return false;
		return brnMenuCloses(event.key, this._menu.orientation(), this._menu.direction() === 'rtl');
	}

	private _type(event: KeyboardEvent): boolean {
		if (this._menu.focusModel === 'virtual') return false;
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
