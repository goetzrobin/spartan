import {
	Directive,
	ElementRef,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { brnFocusStaysInside } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnPressInput,
	type BrnTriggerPress,
	brnPressInput,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnSelectStore } from './brn-select-store';
import type { BrnSelectOpening } from './model/brn-select-model';

function isTypeaheadKey(event: KeyboardEvent): boolean {
	return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

@Directive({
	selector: 'button[brnSelectTrigger]',
	exportAs: 'brnSelectTrigger',
	host: {
		role: 'combobox',
		type: 'button',
		'aria-haspopup': 'listbox',
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_popover.isOpen()',
		'[attr.aria-controls]': '_popover.isOpen() ? _popover.contentId() : null',
		'[attr.aria-readonly]': '_select.control.readonly() ? "true" : null',
		'[attr.aria-required]': '_select.control.required() ? "true" : null',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-pressed]': '_popover.isOpen() ? "" : null',
		'[attr.data-placeholder]': '_select.placeholder() ? "" : null',
		'[attr.data-readonly]': '_select.control.readonly() ? "" : null',
		'[attr.data-required]': '_select.control.required() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.tabindex]': '_disabled() ? "-1" : "0"',
		'(pointerdown)': 'onPointerDown($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
		'(focus)': 'onFocus()',
		'(blur)': 'onBlur($event)',
	},
})
export class BrnSelectTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _select = inject(BrnSelectStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._select.control.disabled());
	private readonly _ownId = computed(() => this.id() ?? this._select.control.controlId());
	public readonly triggerId = computed(() => this._cell.id() ?? this._ownId());

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(this._ownId()));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnPressInput(event));
	}

	protected onMouseDown(event: MouseEvent): void {
		if (event.button !== 0) return;
		this._press(this._cell.lastInput(), 'activate', event, 'none');
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) this._press('keyboard', 'activate', event, 'first');
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this._disabled()) return;
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!this._popover.isOpen()) {
				this._press('keyboard', 'list-navigation', event, event.key === 'ArrowUp' ? 'last' : 'first');
			}
			return;
		}
		if (!isTypeaheadKey(event)) return;
		const result = this._select.send({ type: 'typed', key: event.key, at: event.timeStamp, highlighted: null });
		if (result.handled) event.preventDefault();
	}

	protected onFocus(): void {
		this._select.send({ type: 'trigger-focused' });
	}

	protected onBlur(event: FocusEvent): void {
		const popup = this._popover.parts.content();
		if (popup !== null && brnFocusStaysInside(popup, event)) return;
		this._select.send({ type: 'focus-left' });
		this._select.control.focusLost();
	}

	private _press(input: BrnPressInput, action: BrnPressAction, cause: Event, highlight: BrnSelectOpening): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		this._select.send({ type: 'opening', highlight });
		this._popover.send({ type: 'trigger-press', trigger, input, action }, cause);
	}
}
