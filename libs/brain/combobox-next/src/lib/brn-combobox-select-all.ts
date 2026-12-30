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
import { brnDefaultButtonType, brnPointerTypeOf } from '@spartan-ng/brain/core';
import { BrnPopover, BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { BrnComboboxGroup } from './brn-combobox-group';
import type { BrnComboboxItemRef } from './brn-combobox-runner';
import { BrnComboboxStore } from './brn-combobox-store';
import type { BrnComboboxEntryRole } from './model/brn-combobox-model';
import { brnComboboxSelectAllState } from './model/brn-combobox-select-all';

export type BrnComboboxSelectAllScope = (value: never) => boolean;

const EVERY_ITEM = (): boolean => true;

@Directive({
	selector: '[brnComboboxSelectAll]',
	exportAs: 'brnComboboxSelectAll',
	host: {
		role: 'option',
		tabindex: '-1',
		'[id]': '_id()',
		'[attr.aria-selected]': 'checked()',
		'[attr.aria-disabled]': '_disabled() ? "true" : null',
		'[attr.data-state]': 'state()',
		'[attr.data-selected]': 'checked() ? "" : null',
		'[attr.data-indeterminate]': 'state() === "mixed" ? "" : null',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.hidden]': 'visible() ? null : ""',
		'(mousedown)': '$event.preventDefault()',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnComboboxSelectAll implements BrnComboboxItemRef, OnInit, OnChanges, AfterContentInit, OnDestroy {
	public readonly of = input<BrnComboboxSelectAllScope | undefined>(undefined);
	public readonly labelInput = input<string | undefined>(undefined, { alias: 'label' });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _store = inject(BrnComboboxStore);
	private readonly _popover = inject(BrnPopover);
	private readonly _group = inject(BrnComboboxGroup, { optional: true });
	private readonly _generatedId = inject(BrnPopoverIds).next('combobox-select-all');

	protected readonly _id = computed(() => this.idInput() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabledInput() || this._store.control.disabled());
	public readonly state = computed(() => brnComboboxSelectAllState(this._store.state(), this, this._store.context()));
	public readonly checked = computed(() => this.state() === 'checked');
	public readonly highlighted = computed(() => this._store.highlighted() === this);
	public readonly visible = computed(() => this._store.visible(this));

	constructor() {
		brnDefaultButtonType();
		const pressed = (event: MouseEvent): void => {
			const result = this._store.send({ type: 'item-pressed', key: this, cause: event });
			if (result.preventDefault) event.preventDefault();
			if (result.stopPropagation) event.stopImmediatePropagation();
			if (result.request.kind === 'item-press-close') this._popover.send({ type: 'item-press' }, result.request.cause);
		};
		inject(DestroyRef).onDestroy(inject(Renderer2).listen(this.element, 'click', pressed, { capture: true }));
	}

	public value(): unknown {
		return null;
	}

	public label(): string {
		return (this.labelInput() ?? this.element.textContent).trim();
	}

	public disabled(): boolean {
		return this.disabledInput();
	}

	public group(): string | null {
		return this._group?.key ?? null;
	}

	public role(): BrnComboboxEntryRole<unknown> {
		const of = this.of();
		return { kind: 'select-all', includes: of === undefined ? EVERY_ITEM : (of as (value: unknown) => boolean) };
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

	protected onPointerMove(event: PointerEvent): void {
		this._store.send({
			type: 'item-hovered',
			key: this,
			pointerType: brnPointerTypeOf(event),
			moved: event.movementX !== 0 || event.movementY !== 0,
		});
	}

	protected onPointerLeave(event: PointerEvent): void {
		const next = event.relatedTarget;
		const onItem = next instanceof Node && this._store.items().some((item) => item.element.contains(next));
		this._store.send({
			type: 'items-left',
			pointerType: brnPointerTypeOf(event),
			to: onItem ? 'another-item' : 'outside',
		});
	}
}

@Directive({
	selector: '[brnComboboxSelectAllIndicator]',
	exportAs: 'brnComboboxSelectAllIndicator',
	host: {
		'aria-hidden': 'true',
		'[attr.data-state]': '_row.state()',
		'[attr.data-selected]': '_row.checked() ? "" : null',
		'[attr.data-indeterminate]': '_row.state() === "mixed" ? "" : null',
		'[attr.hidden]': '_row.state() !== "unchecked" || keepMounted() ? null : ""',
	},
})
export class BrnComboboxSelectAllIndicator {
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _row = inject(BrnComboboxSelectAll);
}
