import {
	Directive,
	ElementRef,
	HostAttributeToken,
	InjectionToken,
	type OnDestroy,
	booleanAttribute,
	computed,
	contentChildren,
	inject,
	input,
	output,
	signal,
} from '@angular/core';
import { brnBooleanOrTrue, brnOptionalBoolean } from '@spartan-ng/brain/core';
import { BrnMenuItemShortcut } from './brn-menu-item-shortcut';
import {
	type BrnMenuItemFocusability,
	type BrnMenuItemRef,
	BrnMenuState,
	type BrnSubmenuControl,
} from './brn-menu-state';
import { type BrnMenuFocusedControl, brnMenuTextEntryFocused } from './model/brn-menu-hover';
import { brnMenuReachable, brnPointerMoved } from './model/brn-menu-navigation';
import { brnMenuMergeTokens } from './model/brn-menu-tokens';

export const BRN_MENU_ITEM_LIST = new InjectionToken<BrnMenuState>('BrnMenuItemList');

export type BrnMenuItemRole = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';

export type BrnMenuChangeReason = 'item-press';

export interface BrnMenuItemActivateDetails {
	readonly reason: BrnMenuChangeReason;
	readonly event: Event;
	cancel(): void;
}

function spokenText(node: Node): string {
	if (node instanceof Element && node.getAttribute('aria-hidden') === 'true') return '';
	if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
	return Array.from(node.childNodes, spokenText).join('');
}

export function brnMenuControlIn(content: HTMLElement | null, node: EventTarget | null): BrnMenuFocusedControl {
	if (!(node instanceof Node) || content?.contains(node) !== true) return { kind: 'outside-menu' };
	if (node instanceof HTMLTextAreaElement) return { kind: 'textarea' };
	if (node instanceof HTMLInputElement) return { kind: 'input', type: node.type };
	return node instanceof HTMLElement && node.isContentEditable ? { kind: 'editable' } : { kind: 'other' };
}

function staticAttribute(name: string): string | null {
	return inject(new HostAttributeToken(name), { optional: true });
}

@Directive({
	selector: '[brnMenuItem]',
	exportAs: 'brnMenuItem',
	host: {
		'[attr.role]': 'role()',
		'[attr.tabindex]': '_tabbable() ? "0" : "-1"',
		'[attr.disabled]': '_focusability() === "native-disabled" ? "" : null',
		'[attr.aria-disabled]': '_focusability() === "enabled" ? null : "true"',
		'[attr.data-disabled]': '_focusability() === "enabled" ? null : ""',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.aria-keyshortcuts]': '_keyShortcuts()',
		'(focus)': 'onFocus()',
		'(blur)': 'onBlur()',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
		'(keyup)': 'onKeyUp($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnMenuItem implements OnDestroy {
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
	public readonly menu = inject(BRN_MENU_ITEM_LIST, { optional: true, self: true }) ?? inject(BrnMenuState);
	public readonly role = signal<BrnMenuItemRole>('menuitem');
	public readonly groupDisabled = signal<() => boolean>(() => false);
	public closesByDefault = true;
	public submenu: BrnSubmenuControl | null = null;

	public readonly isDisabled = computed(() => this.disabled() || this.groupDisabled()() || this.menu.disabled());
	protected readonly _focusability = computed<BrnMenuItemFocusability>(() => {
		if (!this.isDisabled()) return 'enabled';
		return this._native && !this.focusableWhenDisabled() ? 'native-disabled' : 'aria-disabled';
	});
	public readonly ref: BrnMenuItemRef = {
		element: this.element,
		focusability: () => this._focusability(),
		label: () => this.label() ?? spokenText(this.element),
		submenu: () => this.submenu,
	};
	public readonly highlighted = computed(() => this.menu.highlighted() === this.ref);
	protected readonly _tabbable = computed(() => this.highlighted() || (this.submenu?.state.popover.isOpen() ?? false));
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
	private readonly _unregister = this.menu.register(this.ref);

	constructor() {
		this.element.addEventListener(
			'click',
			(event) => {
				this._blockWhenDisabled(event);
			},
			true,
		);
	}

	ngOnDestroy(): void {
		this._unregister();
	}

	protected onFocus(): void {
		this.menu.setHighlighted(this.ref);
	}

	protected onBlur(): void {
		this.menu.clearHighlighted(this.ref);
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
		if (this.closeOnClick() ?? this.closesByDefault) this.menu.pressItem(event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.target !== this.element || (event.key !== 'Enter' && event.key !== ' ')) return;
		if (event.key === ' ' && this.menu.isTyping()) return;
		event.preventDefault();
		this.element.click();
	}

	protected onKeyUp(event: KeyboardEvent): void {
		if (event.key === ' ') event.preventDefault();
	}

	protected onPointerMove(event: PointerEvent): void {
		if (event.pointerType === 'touch' || !this.menu.highlightItemOnHover()) return;
		if (!brnPointerMoved(event)) return;
		if (this.menu.inGrace({ x: event.clientX, y: event.clientY }, this.ref)) return;
		if (this.highlighted() || this._textEntryFocused() || !brnMenuReachable(this._focusability(), 'pointer')) return;
		this.element.focus({ preventScroll: true });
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
		if (event.pointerType === 'touch' || !this.highlighted()) return;
		if (this.submenu?.state.popover.isOpen() || this.menu.itemAt(event.relatedTarget) !== null) return;
		this.menu.focusContent();
	}
}
