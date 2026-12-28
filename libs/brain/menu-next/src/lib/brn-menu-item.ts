import {
	Directive,
	ElementRef,
	HostAttributeToken,
	InjectionToken,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	contentChildren,
	inject,
	input,
	output,
	untracked,
} from '@angular/core';
import {
	type BrnUnhighlightCause,
	brnBooleanOrTrue,
	brnDefaultButtonType,
	brnOptionalBoolean,
	brnPointerTypeOf,
} from '@spartan-ng/brain/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { brnMenuFilterEntryOf } from './brn-menu-filter-items';
import { BrnMenuGroup } from './brn-menu-group';
import { brnMenuControlIn, brnMenuSpokenText } from './brn-menu-item-dom';
import { BrnMenuItemShortcut } from './brn-menu-item-shortcut';
import { type BrnMenuItemFocusability, type BrnMenuItemRef, BrnMenuStore } from './brn-menu-store';
import { type BrnMenuFocusedControl, brnMenuTextEntryFocused } from './model/brn-menu-hover';
import { brnMenuReachable } from './model/brn-menu-navigation';
import { brnMenuMergeTokens } from './model/brn-menu-tokens';

export const BRN_MENU_ITEM_LIST = new InjectionToken<BrnMenuStore>('BrnMenuItemList');

export type BrnMenuItemRole = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';

export interface BrnMenuItemKind {
	readonly role: BrnMenuItemRole;
	readonly closesByDefault: boolean;
	readonly submenu: BrnMenuStore | null;
	groupDisabled(): boolean;
	rested(): void;
	unhighlighted(cause: BrnUnhighlightCause): void;
	abandoned(): void;
}

export const BRN_MENU_ITEM_KIND = new InjectionToken<BrnMenuItemKind>('BrnMenuItemKind');

export const BRN_MENU_PLAIN_ITEM: BrnMenuItemKind = {
	role: 'menuitem',
	closesByDefault: true,
	submenu: null,
	groupDisabled: () => false,
	rested: () => undefined,
	unhighlighted: () => undefined,
	abandoned: () => undefined,
};

export type BrnMenuChangeReason = 'item-press';

export interface BrnMenuItemActivateDetails {
	readonly reason: BrnMenuChangeReason;
	readonly event: Event;
	cancel(): void;
}

function staticAttribute(name: string): string | null {
	return inject(new HostAttributeToken(name), { optional: true });
}

@Directive({
	selector: '[brnMenuItem]',
	exportAs: 'brnMenuItem',
	host: {
		'[attr.role]': 'role',
		'[hidden]': '_hidden()',
		'[attr.tabindex]': '_tabbable() ? "0" : "-1"',
		'[attr.disabled]': '_focusability() === "native-disabled" ? "" : null',
		'[attr.aria-disabled]': '_focusability() === "enabled" ? null : "true"',
		'[attr.data-disabled]': '_focusability() === "enabled" ? null : ""',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.aria-keyshortcuts]': '_keyShortcuts()',
		'(focusin)': 'onFocusIn($event)',
		'(focusout)': 'onFocusOut($event)',
		'(click)': 'onClick($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(keydown)': 'onKeyDown($event)',
		'(keyup)': 'onKeyUp($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnMenuItem implements OnChanges, OnInit, OnDestroy {
	public readonly hidden = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly focusableWhenDisabled = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly closeOnClick = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly label = input<string | undefined>(undefined);
	public readonly ariaDescribedby = input<string | null>(staticAttribute('aria-describedby'), {
		alias: 'aria-describedby',
	});
	public readonly ariaKeyshortcuts = input<string | null>(staticAttribute('aria-keyshortcuts'), {
		alias: 'aria-keyshortcuts',
	});

	public readonly activateDetails = output<BrnMenuItemActivateDetails>();

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _native = this.element instanceof HTMLButtonElement;
	public readonly menu = inject(BRN_MENU_ITEM_LIST, { optional: true, self: true }) ?? inject(BrnMenuStore);
	private readonly _popover = this.menu.popover;
	private readonly _kind = inject(BRN_MENU_ITEM_KIND, { optional: true, self: true }) ?? BRN_MENU_PLAIN_ITEM;
	public readonly role = this._kind.role;
	private readonly _group = inject(BrnMenuGroup, { optional: true });
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-item');

	public readonly isDisabled = computed(() => this.disabled() || this._kind.groupDisabled() || this.menu.disabled());
	protected readonly _focusability = computed<BrnMenuItemFocusability>(() => {
		if (!this.isDisabled()) return 'enabled';
		return this._native && !this.focusableWhenDisabled() ? 'native-disabled' : 'aria-disabled';
	});
	public readonly ref: BrnMenuItemRef = {
		element: this.element,
		id: () => this.element.id || null,
		group: () => (this._group?.menu === this.menu ? this._group.filterKey : null),
		hidden: () => this.hidden() || (this._group?.menu === this.menu && this._group.hidden()),
		press: (cause) => {
			this._press(cause);
		},
		focusability: () => this._focusability(),
		label: () => this.label() ?? brnMenuSpokenText(this.element),
		submenu: () => this._kind.submenu,
		unhighlighted: (cause) => {
			this._kind.unhighlighted(cause);
		},
		rested: () => {
			this._kind.rested();
		},
		abandoned: () => {
			this._kind.abandoned();
		},
	};
	public readonly highlighted = computed(() => this.menu.highlighted() === this.ref);
	protected readonly _hidden = computed(() => this.hidden() || this.menu.filter?.shows(this.ref) === false);
	protected readonly _tabbable = computed(
		() => this.menu.focusModel === 'roving' && (this.highlighted() || this._submenuOpen()),
	);
	private readonly _shortcuts = contentChildren(BrnMenuItemShortcut, { descendants: true });
	protected readonly _describedBy = computed(() =>
		brnMenuMergeTokens(
			this.ariaDescribedby(),
			this._shortcuts().map((shortcut) => shortcut.shortcutId()),
		),
	);
	protected readonly _keyShortcuts = computed(() =>
		brnMenuMergeTokens(
			this.ariaKeyshortcuts(),
			this._shortcuts().flatMap((shortcut) => shortcut.keys() ?? []),
		),
	);

	constructor() {
		brnDefaultButtonType();
		this.menu.send({ type: 'item-registered', item: this.ref });
		this.element.addEventListener(
			'click',
			(event) => {
				this._blockWhenDisabled(event);
			},
			true,
		);
	}

	ngOnInit(): void {
		if (this.menu.filter === null) return;
		if (this.element.id === '') this.element.id = this._generatedId;
		if (untracked(() => this.ref.hidden())) {
			this.menu.send({ type: 'item-hidden', item: this.ref });
			return;
		}
		const entry = untracked(() => brnMenuFilterEntryOf(this.ref));
		this.menu.send({ type: 'filter', event: { type: 'item-registered', entry } });
	}

	ngOnChanges(): void {
		if (this.menu.filter !== null) this.menu.send({ type: 'items-changed' });
	}

	ngOnDestroy(): void {
		this.menu.send({ type: 'item-unregistered', item: this.ref });
	}

	protected onFocusIn(event: FocusEvent): void {
		this.menu.send({ type: 'item-focused', item: this.ref }, event);
	}

	protected onFocusOut(event: FocusEvent): void {
		const to = event.relatedTarget;
		if (to instanceof Node && this.element.contains(to)) return;
		this.menu.send({ type: 'item-blurred', item: this.ref }, event);
	}

	protected onClick(event: MouseEvent): void {
		if (this._focusability() !== 'enabled') return;
		const decision = new AbortController();
		this.activateDetails.emit({
			reason: 'item-press',
			event,
			cancel: () => {
				decision.abort();
			},
		});
		if (decision.signal.aborted) return;
		if (this.closeOnClick() ?? this._kind.closesByDefault) this._popover.send({ type: 'item-press' }, event);
	}

	protected onMouseDown(event: MouseEvent): void {
		if (this.menu.focusModel === 'virtual') event.preventDefault();
	}

	private _press(cause: KeyboardEvent): void {
		const { ctrlKey, shiftKey, altKey, metaKey } = cause;
		if (ctrlKey || shiftKey || altKey || metaKey) {
			const held = { ctrlKey, shiftKey, altKey, metaKey };
			this.element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...held }));
			return;
		}
		this.element.click();
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.target !== this.element || (event.key !== 'Enter' && event.key !== ' ')) return;
		if (event.key === ' ' && this.menu.isTyping(event.timeStamp)) return;
		event.preventDefault();
		this.element.click();
	}

	protected onKeyUp(event: KeyboardEvent): void {
		if (event.key === ' ') event.preventDefault();
	}

	protected onPointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch' || !this.menu.highlightItemOnHover()) return;
		const moved = this.menu.send({
			type: 'pointer-moved',
			point: { x: event.clientX, y: event.clientY },
			item: this.ref,
			focusable:
				(this.menu.focusModel === 'virtual' || !this._textEntryFocused()) &&
				brnMenuReachable(this._focusability(), 'pointer'),
		});
		if (moved.pointer === 'focus') this.element.focus({ preventScroll: true });
		if (moved.pointer !== 'highlight') return;
		const pointerType = brnPointerTypeOf(event);
		this.menu.send({ type: 'filter', event: { type: 'item-hovered', key: this.ref, pointerType, moved: true } }, event);
	}

	private _textEntryFocused(): boolean {
		return brnMenuTextEntryFocused(this._focusedControl());
	}

	private _focusedControl(): BrnMenuFocusedControl {
		return brnMenuControlIn(this.menu.content(), this.element.ownerDocument.activeElement);
	}

	private _blockWhenDisabled(event: MouseEvent): void {
		if (this._focusability() === 'enabled') return;
		event.preventDefault();
		event.stopImmediatePropagation();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		const toItem = this.menu.itemAt(event.relatedTarget) !== null;
		if (this.menu.filter !== null && !this._submenuOpen()) {
			const to = toItem ? 'another-item' : 'outside';
			this.menu.send(
				{ type: 'filter', event: { type: 'items-left', pointerType: brnPointerTypeOf(event), to } },
				event,
			);
		}
		this.menu.send(
			{
				type: 'pointer-left-item',
				item: this.ref,
				toItem,
				submenuOpen: this._submenuOpen(),
			},
			event,
		);
	}

	private _submenuOpen(): boolean {
		return this._kind.submenu?.popover.isOpen() ?? false;
	}
}
