import {
	type AfterContentInit,
	DestroyRef,
	Directive,
	ElementRef,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	Renderer2,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import type { BrnPointerType } from '@spartan-ng/brain/core';
import { BrnPopover, BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { brnSelectStringLabel } from '@spartan-ng/brain/select-next';
import { BrnComboboxGroup } from './brn-combobox-group';
import { BRN_COMBOBOX_OPTIONS, brnComboboxEqualityOf } from './brn-combobox-options';
import type { BrnComboboxItemRef } from './brn-combobox-runner';
import { BrnComboboxStore } from './brn-combobox-store';
import { brnComboboxCollectionLabel } from './model/brn-combobox-items';

function pointerTypeOf(event: PointerEvent): BrnPointerType {
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}

function linkOf(target: EventTarget | null): string | null {
	const href = target instanceof Element ? (target.closest('a')?.getAttribute('href') ?? null) : null;
	return href === '' ? null : href;
}

@Directive({
	selector: '[brnComboboxItem]',
	exportAs: 'brnComboboxItem',
	host: {
		role: 'option',
		tabindex: '-1',
		'[id]': '_id()',
		'[attr.aria-selected]': 'selected()',
		'[attr.aria-disabled]': '_disabled() ? "true" : null',
		'[attr.data-selected]': 'selected() ? "" : null',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.hidden]': 'visible() ? null : ""',
		'(mousedown)': 'onMouseDown($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnComboboxItem implements BrnComboboxItemRef, OnInit, OnChanges, AfterContentInit, OnDestroy {
	public readonly itemValue = input<unknown>(null, { alias: 'value' });
	public readonly labelInput = input<string | undefined>(undefined, { alias: 'label' });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _store = inject(BrnComboboxStore);
	private readonly _options = inject(BRN_COMBOBOX_OPTIONS);
	private readonly _popover = inject(BrnPopover);
	private readonly _group = inject(BrnComboboxGroup, { optional: true });
	private readonly _generatedId = inject(BrnPopoverIds).next('combobox-item');

	protected readonly _id = computed(() => this.idInput() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabledInput() || this._store.control.disabled());
	public readonly selected = computed(() => this._store.selected(this));
	public readonly highlighted = computed(() => this._store.highlighted() === this);
	public readonly visible = computed(() => this._store.visible(this));

	constructor() {
		const pressed = (event: MouseEvent): void => {
			const cause = this._store.pressCause(this) ?? event;
			const href = linkOf(event.target);
			if (href !== null) {
				const link = this._store.send({ type: 'item-link-pressed', target: href.startsWith('#') ? 'hash' : 'page' });
				if (link.request.kind === 'close') this._popover.send({ type: 'item-press' }, cause);
				return;
			}
			const result = this._store.send({ type: 'item-pressed', key: this, cause: event });
			if (result.preventDefault) event.preventDefault();
			if (result.stopPropagation) event.stopImmediatePropagation();
			if (result.request.kind === 'close') this._popover.send({ type: 'item-press' }, cause);
		};
		inject(DestroyRef).onDestroy(inject(Renderer2).listen(this.element, 'click', pressed, { capture: true }));
	}

	public value(): unknown {
		return this.itemValue();
	}

	public label(): string {
		const equal = brnComboboxEqualityOf(this._options.isItemEqualToValue());
		return brnComboboxCollectionLabel(this._options.items(), this.itemValue(), equal, () => this._ownLabel());
	}

	private _ownLabel(): string {
		const itemToStringLabel = this._options.itemToStringLabel();
		if (itemToStringLabel !== undefined) return brnSelectStringLabel(this.itemValue(), itemToStringLabel);
		return (this.labelInput() ?? this.element.textContent).trim();
	}

	public disabled(): boolean {
		return this.disabledInput();
	}

	public group(): string | null {
		return this._group?.key ?? null;
	}

	ngOnInit(): void {
		this._store.itemAdded(this);
	}

	ngOnChanges(): void {
		this._store.itemChanged(this);
	}

	ngAfterContentInit(): void {
		this._store.itemChanged(this);
	}

	ngOnDestroy(): void {
		this._store.itemRemoved(this);
	}

	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
	}

	protected onPointerMove(event: PointerEvent): void {
		this._store.send({
			type: 'item-hovered',
			key: this,
			pointerType: pointerTypeOf(event),
			moved: event.movementX !== 0 || event.movementY !== 0,
		});
	}

	protected onPointerLeave(event: PointerEvent): void {
		const next = event.relatedTarget;
		const onItem = next instanceof Node && this._store.items().some((item) => item.element.contains(next));
		this._store.send({
			type: 'items-left',
			pointerType: pointerTypeOf(event),
			to: onItem ? 'another-item' : 'outside',
		});
	}
}

@Directive({
	selector: '[brnComboboxItemIndicator]',
	exportAs: 'brnComboboxItemIndicator',
	host: {
		'aria-hidden': 'true',
		'[attr.data-selected]': '_item.selected() ? "" : null',
		'[attr.hidden]': '_item.selected() || keepMounted() ? null : ""',
	},
})
export class BrnComboboxItemIndicator {
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _item = inject(BrnComboboxItem);
}
