import {
	Directive,
	ElementRef,
	InjectionToken,
	type OnDestroy,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import { type BrnMenuItemRef, BrnMenuState, type BrnSubmenuControl } from './brn-menu-state';

export const BRN_MENU_ITEM_LIST = new InjectionToken<BrnMenuState>('BrnMenuItemList');

export type BrnMenuItemRole = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';

const NON_TEXT_INPUTS: readonly string[] = [
	'button',
	'checkbox',
	'color',
	'file',
	'hidden',
	'image',
	'radio',
	'range',
	'reset',
	'submit',
];

function editsText(node: Element | null): boolean {
	if (node instanceof HTMLTextAreaElement) return true;
	if (node instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(node.type);
	return node instanceof HTMLElement && node.isContentEditable;
}

function optionalBoolean(value: unknown): boolean | undefined {
	return value === undefined ? undefined : booleanAttribute(value);
}

@Directive({
	selector: '[brnMenuItem]',
	exportAs: 'brnMenuItem',
	host: {
		'[attr.role]': 'role()',
		'[attr.tabindex]': 'highlighted() ? "0" : "-1"',
		'[attr.disabled]': 'null',
		'[attr.aria-disabled]': 'isDisabled() ? "true" : null',
		'[attr.data-disabled]': 'isDisabled() ? "" : null',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'(focus)': 'onFocus()',
		'(blur)': 'onBlur()',
		'(click)': 'onClick()',
		'(keydown)': 'onKeyDown($event)',
		'(keyup)': 'onKeyUp($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnMenuItem implements OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly closeOnClick = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
	public readonly label = input<string | undefined>(undefined);

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly menu = inject(BRN_MENU_ITEM_LIST, { optional: true, self: true }) ?? inject(BrnMenuState);
	public readonly role = signal<BrnMenuItemRole>('menuitem');
	public readonly groupDisabled = signal<() => boolean>(() => false);
	public closesByDefault = true;
	public submenu: BrnSubmenuControl | null = null;

	public readonly isDisabled = computed(() => this.disabled() || this.groupDisabled()());
	public readonly ref: BrnMenuItemRef = {
		element: this.element,
		disabled: () => this.isDisabled(),
		label: () => this.label() ?? this.element.textContent,
		submenu: () => this.submenu,
	};
	public readonly highlighted = computed(() => this.menu.highlighted() === this.ref);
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

	protected onClick(): void {
		if (!this.isDisabled() && (this.closeOnClick() ?? this.closesByDefault)) this.menu.closeTree();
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
		if (event.movementX === 0 && event.movementY === 0) return;
		if (this.menu.inGrace({ x: event.clientX, y: event.clientY }, this.ref)) return;
		if (this.highlighted() || this._typingInMenu()) return;
		this.element.focus({ preventScroll: true });
	}

	private _typingInMenu(): boolean {
		const active = this.element.ownerDocument.activeElement;
		return this.menu.content()?.contains(active) === true && editsText(active);
	}

	private _blockWhenDisabled(event: MouseEvent): void {
		if (!this.isDisabled()) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'touch' || !this.highlighted()) return;
		if (this.submenu?.state.popover.isOpen() || this.menu.itemAt(event.relatedTarget) !== null) return;
		this.menu.focusContent();
	}
}
