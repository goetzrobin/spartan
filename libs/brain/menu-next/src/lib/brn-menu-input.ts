import { Directive, ElementRef, type OnDestroy, booleanAttribute, computed, inject, input } from '@angular/core';
import { brnModifiersOf } from '@spartan-ng/brain/core';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/filter-next';
import { BrnPopover, BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { injectBrnMenuFilter } from './brn-menu-filter-part';
import type { BrnMenuInputRef } from './brn-menu-filter-types';
import { BrnMenuStore } from './brn-menu-store';

const IME_KEY_CODE = 229;

function keyPressOf(event: KeyboardEvent, field: HTMLInputElement): BrnFilterKeyPress {
	return {
		key: event.key,
		modifiers: brnModifiersOf(event),
		composing: event.isComposing || event.keyCode === IME_KEY_CODE,
		caret: { kind: 'field', start: field.selectionStart, end: field.selectionEnd, length: field.value.length },
	};
}

/** The text field of a filterable menu. It keeps the focus while the arrow keys walk the items. */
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
		'(blur)': '_filter.list.inputBlurred()',
		'(pointerdown)': '_filter.list.inputPressed()',
		'(mouseenter)': '_filter.list.inputHovered()',
	},
})
export class BrnMenuInput implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _menu = inject(BrnMenuStore);
	private readonly _popover = inject(BrnPopover);
	protected readonly _filter = injectBrnMenuFilter('brnMenuInput');
	private readonly _element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-input');
	public readonly inputId = computed(() => this.id() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabled() || this._menu.disabled());
	protected readonly _controls = computed(() => this._menu.list()?.id() || null);
	protected readonly _active = computed(() => this._filter.highlighted()?.id() ?? null);
	private readonly _ref: BrnMenuInputRef = {
		element: this._element,
		focus: () => {
			this._element.focus({ preventScroll: true });
		},
		write: (value) => {
			if (this._element.value !== value) this._element.value = value;
		},
	};

	constructor() {
		this._filter.inputRendered(this._ref);
	}

	ngOnDestroy(): void {
		this._filter.inputRemoved(this._ref);
	}

	protected onInput(event: Event): void {
		const composing = event instanceof InputEvent && event.isComposing;
		this._menu.reporting(event, 'none', () => {
			this._filter.edited(this._element.value, composing);
		});
	}

	protected onCompositionEnd(event: CompositionEvent): void {
		this._menu.reporting(event, 'none', () => {
			this._filter.compositionEnded(this._element.value);
		});
	}

	protected onFocus(event: FocusEvent): void {
		this._menu.reporting(event, 'none', () => {
			this._filter.inputFocused(this._menu.itemAt(event.relatedTarget) !== null);
		});
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		const result = this._menu.reporting(event, 'keyboard', () =>
			this._filter.list.keyPressed(keyPressOf(event, this._element)),
		);
		if (result.preventDefault) event.preventDefault();
		if (result.stopPropagation) event.stopPropagation();
		if (result.action === 'activate') this._filter.highlighted()?.press(event);
		if (result.action === 'close') this._popover.send({ type: 'popup-tab', backward: true });
	}
}

/** Empties the query of a filterable menu. Hidden while there is none, and left out of the tab order. */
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
		this._menu.reporting(event, 'none', () => {
			this._filter.list.clearPressed();
		});
	}
}
