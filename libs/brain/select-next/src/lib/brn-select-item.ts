import {
	type AfterContentInit,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	Renderer2,
} from '@angular/core';
import { brnDefaultButtonType, BrnIds, type BrnPointerType, brnPointerTypeOf, brnPx } from '@spartan-ng/brain/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnSelectMeasuredPart } from './brn-select-align-dom';
import { brnSelectKeyHandled, brnSelectKeyPress } from './brn-select-keys';
import { injectBrnSelectStore } from './brn-select-parent';
import type { BrnSelectItemRef } from './brn-select-runner';
import type { BrnSelectClick } from './model/brn-select-model';

function pointerTypeOf(event: MouseEvent): BrnPointerType {
	return event instanceof PointerEvent ? brnPointerTypeOf(event) : 'mouse';
}

@Directive({
	selector: '[brnSelectItem]',
	exportAs: 'brnSelectItem',
	host: {
		role: 'option',
		'[id]': 'itemId()',
		'[attr.hidden]': '_shown() ? null : ""',
		'[attr.aria-selected]': 'selected()',
		'[attr.aria-disabled]': '_disabled() ? "true" : null',
		'[attr.data-selected]': 'selected() ? "" : null',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'[attr.data-focus-visible]': '_focusVisible() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.tabindex]': '_tabbable() ? "0" : "-1"',
		'(focus)': 'onFocus()',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerdown)': 'onPointerDown($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(mouseup)': 'onMouseUp($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnSelectItem implements BrnSelectItemRef, OnInit, OnChanges, AfterContentInit, OnDestroy {
	public readonly itemValue = input<unknown>(null, { alias: 'value' });
	public readonly labelInput = input<string | undefined>(undefined, { alias: 'label' });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly id = input<string | undefined>(undefined);

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _select = injectBrnSelectStore('brnSelectItem');
	private readonly _popover = inject(BrnPopover);

	private readonly _generatedId = inject(BrnIds).next('brn-select-item-');
	public readonly itemId = computed(() => this.id() ?? this._generatedId);
	protected readonly _shown = computed(() => this._select.shows(this));
	protected readonly _disabled = computed(() => this._select.itemDisabled(this));
	public readonly selected = computed(() => this._select.selected(this));
	public readonly highlighted = computed(() => this._select.highlighted() === this);
	protected readonly _tabbable = computed(() => this._select.tabbable() === this);
	protected readonly _focusVisible = computed(() => this._select.focusVisible() === this);

	constructor() {
		brnDefaultButtonType();
		const block = (event: Event): void => {
			if (!this._disabled()) return;
			event.preventDefault();
			event.stopImmediatePropagation();
		};
		inject(DestroyRef).onDestroy(inject(Renderer2).listen(this.element, 'click', block, { capture: true }));
	}

	public value(): unknown {
		return this.itemValue();
	}

	public label(): string | null {
		return (this.labelInput() ?? this.element.textContent).trim();
	}

	public disabled(): boolean {
		return this.disabledInput();
	}

	ngOnInit(): void {
		this._select.itemAdded(this);
	}

	ngOnChanges(): void {
		this._select.itemChanged(this);
	}

	ngAfterContentInit(): void {
		this._select.itemChanged(this);
	}

	ngOnDestroy(): void {
		this._select.itemRemoved(this);
	}

	protected onFocus(): void {
		this._select.send({ type: 'item-focused', key: this });
	}

	protected onPointerEnter(event: PointerEvent): void {
		this._select.send({ type: 'item-entered', key: this, pointerType: pointerTypeOf(event) });
	}

	protected onPointerDown(event: PointerEvent): void {
		this._select.send({ type: 'item-pointer-down', key: this, pointerType: pointerTypeOf(event) });
	}

	protected onMouseDown(event: MouseEvent): void {
		if (this._select.filterable) event.preventDefault();
	}

	protected onPointerMove(event: PointerEvent): void {
		if (event.pointerType === 'mouse' && event.buttons === 1) {
			this._select.send({ type: 'item-dragged', dy: brnPx(event.movementY) });
		}
		this._select.send({
			type: 'item-hovered',
			key: this,
			pointerType: pointerTypeOf(event),
			moved: event.movementX !== 0 || event.movementY !== 0,
		});
	}

	protected onPointerLeave(event: PointerEvent): void {
		const next = event.relatedTarget;
		const onItem = next instanceof Node && this._select.items().some((item) => item.element.contains(next));
		this._select.send({
			type: 'items-left',
			pointerType: pointerTypeOf(event),
			to: onItem ? 'another-item' : 'outside',
		});
	}

	protected onMouseUp(event: MouseEvent): void {
		const result = this._select.send({ type: 'item-released', key: this, cause: event });
		if (result.request === 'close') this._popover.send({ type: 'item-press' }, event);
	}

	protected onClick(event: MouseEvent): void {
		const click: BrnSelectClick =
			event.detail === 0
				? { kind: 'virtual', pointerData: event instanceof PointerEvent }
				: { kind: 'pointer', pointerType: pointerTypeOf(event) };
		const result = this._select.send({ type: 'item-clicked', key: this, click, cause: event });
		if (result.request === 'close') this._popover.send({ type: 'item-press' }, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.target !== this.element) return;
		const press = brnSelectKeyPress(event, { kind: 'item', key: this });
		const result = this._select.send({ type: 'key-pressed', press, cause: event });
		brnSelectKeyHandled(result, event);
		if (result.request === 'close') this._popover.send({ type: 'item-press' }, event);
	}
}

@Directive({
	selector: '[brnSelectItemText]',
	exportAs: 'brnSelectItemText',
})
export class BrnSelectItemText implements OnInit, OnDestroy {
	public readonly item = brnRequiredSelectItem();
	private readonly _select = injectBrnSelectStore('brnSelectItemText');
	private readonly _part = brnSelectMeasuredPart(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);

	ngOnInit(): void {
		this._select.send({ type: 'item-text-added', key: this.item, text: this._part });
	}

	ngOnDestroy(): void {
		this._select.send({ type: 'item-text-removed', text: this._part });
	}
}

function brnRequiredSelectItem(): BrnSelectItem {
	const item = inject(BrnSelectItem, { optional: true });
	if (item === null) {
		throw new Error(
			'BrnSelect: brnSelectItemText must be placed inside an element with brnSelectItem. ' +
				'The text is the label of the item it is placed in. ' +
				'Fix: move it into an element with `brnSelectItem`.',
		);
	}
	return item;
}
