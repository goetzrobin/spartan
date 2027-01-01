import { Directive, ElementRef, type OnDestroy, booleanAttribute, computed, inject, input } from '@angular/core';
import { type BrnFilterKeyPress, brnModifiersOf } from '@spartan-ng/brain/core';
import { BrnPopover, BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { injectBrnMenuFilter } from './brn-menu-filter-part';
import type { BrnMenuInputRef } from './brn-menu-filter-types';
import { brnMenuAndroid, brnMenuComposing } from './brn-menu-item-dom';
import { BrnMenuPopup } from './brn-menu-popup';
import { BrnMenuStore } from './brn-menu-store';
import type { BrnMenuKeyFrom } from './model/brn-menu-context';

function keyPressOf(event: KeyboardEvent, field: HTMLInputElement): BrnFilterKeyPress {
	return {
		key: event.key,
		modifiers: brnModifiersOf(event),
		composing: brnMenuComposing(event),
		caret: { kind: 'field', start: field.selectionStart, end: field.selectionEnd, length: field.value.length },
	};
}

@Directive({
	selector: 'input[brnMenuInput]',
	exportAs: 'brnMenuInput',
	host: {
		type: 'text',
		role: 'searchbox',
		inputmode: 'search',
		name: 'search',
		form: 'brn-menu-input-no-form',
		autocomplete: 'off',
		autocorrect: 'off',
		autocapitalize: 'none',
		spellcheck: 'false',
		'[id]': 'inputId()',
		'[value]': '_filter.inputValue()',
		'[disabled]': '_disabled()',
		'[attr.aria-controls]': '_controls()',
		'[attr.aria-activedescendant]': '_active()',
		'[attr.data-highlighted]': '_filter.inputHighlighted() ? "" : null',
		'(input)': 'onInput($event)',
		'(compositionend)': 'onCompositionEnd($event)',
		'(keydown)': 'onKeyDown($event)',
		'(focus)': 'onFocus($event)',
		'(blur)': 'onBlur($event)',
		'(pointerdown)': 'onPointerDown($event)',
		'(mouseenter)': 'onMouseEnter($event)',
	},
})
export class BrnMenuInput implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _menu = inject(BrnMenuStore);
	private readonly _popover = inject(BrnPopover);
	private readonly _popup = inject(BrnMenuPopup, { optional: true });
	protected readonly _filter = injectBrnMenuFilter('brnMenuInput');
	private readonly _element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	/** Some Android keyboards treat all typing as one composition, so there each edit counts at once. */
	private readonly _android = brnMenuAndroid(this._element);
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-input');
	public readonly inputId = computed(() => this.id() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabled() || this._menu.disabled());
	protected readonly _controls = computed(() => this._menu.list()?.id() || null);
	protected readonly _active = computed(() => this._menu.highlighted()?.id() ?? null);
	private readonly _ref: BrnMenuInputRef = {
		element: this._element,
		focus: () => {
			this._element.focus({ preventScroll: true });
		},
		focused: () => this._element.matches(':focus'),
		press: (event, from) => {
			this._keyed(event, from);
		},
		write: (value) => {
			if (this._element.value !== value) this._element.value = value;
		},
	};

	constructor() {
		this._menu.send({ type: 'input-rendered', input: this._ref });
	}

	ngOnDestroy(): void {
		this._menu.send({ type: 'input-removed', input: this._ref });
	}

	protected onInput(event: Event): void {
		const composing = !this._android && event instanceof InputEvent && event.isComposing;
		this._menu.send({ type: 'filter', event: { type: 'input-edited', value: this._element.value, composing } }, event);
	}

	protected onCompositionEnd(event: CompositionEvent): void {
		if (this._android) return;
		this._menu.send({ type: 'filter', event: { type: 'composition-ended', value: this._element.value } }, event);
	}

	protected onFocus(event: FocusEvent): void {
		const from = this._menu.itemAt(event.relatedTarget) === null ? 'elsewhere' : 'item';
		this._menu.send({ type: 'input-focused', from }, event);
	}

	protected onBlur(event: FocusEvent): void {
		this._menu.send({ type: 'filter', event: { type: 'input-blurred' } }, event);
	}

	protected onPointerDown(event: PointerEvent): void {
		this._menu.send({ type: 'filter', event: { type: 'input-pressed' } }, event);
	}

	protected onMouseEnter(event: MouseEvent): void {
		this._menu.send({ type: 'filter', event: { type: 'input-hovered' } }, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		this._keyed(event, 'input');
	}

	private _keyed(event: KeyboardEvent, from: BrnMenuKeyFrom): void {
		if (event.defaultPrevented) return;
		const press = keyPressOf(event, this._element);
		const { key } = this._menu.send(
			{ type: 'input-key-pressed', from, press, unreachable: this._filter.unreachable() },
			event,
		);
		if (key.preventDefault) event.preventDefault();
		if (key.stopPropagation) event.stopPropagation();
		if (key.action === 'submenu' && this._menu.highlighted()?.submenuKeyPressed(event) !== true) {
			this._popup?.listKeyPressed(event);
		}
		if (key.action === 'activate') this._menu.highlighted()?.press(event);
		if (key.action === 'close') this._popover.send({ type: 'popup-tab', backward: true });
	}
}

@Directive({
	selector: 'button[brnMenuClear]',
	exportAs: 'brnMenuClear',
	host: {
		type: 'button',
		tabindex: '-1',
		'aria-hidden': 'true',
		'[hidden]': '!_filter.clearable()',
		'[disabled]': '_disabled()',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': '$event.preventDefault()',
		'(click)': 'onClick($event)',
	},
})
export class BrnMenuClear {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _menu = inject(BrnMenuStore);
	protected readonly _filter = injectBrnMenuFilter('brnMenuClear');
	protected readonly _disabled = computed(() => this.disabled() || this._menu.disabled());

	protected onClick(event: MouseEvent): void {
		if (this._disabled()) return;
		this._menu.send({ type: 'filter', event: { type: 'clear-pressed' } }, event);
	}
}
