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
import {
	BRN_COMBOBOX_ITEM_ROLE,
	type BrnComboboxEntryRole,
	type BrnComboboxItemRef,
} from '@spartan-ng/brain/combobox-next';
import { brnClosestLinkHref, brnDefaultButtonType, brnPointerTypeOf } from '@spartan-ng/brain/core';
import { BrnPopover, BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { BrnAutocompleteGroup } from './brn-autocomplete-group';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

@Directive({
	selector: '[brnAutocompleteItem]',
	exportAs: 'brnAutocompleteItem',
	host: {
		role: 'option',
		tabindex: '-1',
		'[id]': '_id()',
		'[attr.aria-disabled]': '_disabled() ? "true" : null',
		'[attr.data-highlighted]': 'highlighted() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.hidden]': 'visible() ? null : ""',
		'(mousedown)': 'onMouseDown($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnAutocompleteItem implements BrnComboboxItemRef, OnInit, OnChanges, AfterContentInit, OnDestroy {
	public readonly itemValue = input<unknown>(undefined, { alias: 'value' });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _store = inject(BrnAutocompleteStore);
	private readonly _popover = inject(BrnPopover);
	private readonly _group = inject(BrnAutocompleteGroup, { optional: true });
	private readonly _generatedId = inject(BrnPopoverIds).next('autocomplete-item');

	protected readonly _id = computed(() => this.idInput() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabledInput() || this._store.control.disabled());
	public readonly highlighted = computed(() => this._store.highlighted() === this);
	public readonly visible = computed(() => this._store.visible(this));

	constructor() {
		brnDefaultButtonType();
		const pressed = (event: MouseEvent): void => {
			const href = brnClosestLinkHref(event.target);
			const target = href?.startsWith('#') === true ? 'hash' : 'page';
			const result =
				href === null
					? this._store.send({ type: 'item-pressed', key: this, cause: event })
					: this._store.send({ type: 'item-link-pressed', target, key: this, cause: event });
			if (href === null && result.preventDefault) event.preventDefault();
			if (href === null && result.stopPropagation) event.stopImmediatePropagation();
			if (result.request.kind === 'item-press-close') this._popover.send({ type: 'item-press' }, result.request.cause);
		};
		inject(DestroyRef).onDestroy(inject(Renderer2).listen(this.element, 'click', pressed, { capture: true }));
	}

	public value(): unknown {
		return this.itemValue();
	}

	public label(): string {
		const value = this.itemValue();
		return value === undefined ? this.element.textContent.trim() : this._store.labelOf(value);
	}

	public disabled(): boolean {
		return this.disabledInput();
	}

	public group(): string | null {
		return this._group?.key ?? null;
	}

	public role(): BrnComboboxEntryRole<unknown> {
		return BRN_COMBOBOX_ITEM_ROLE;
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
			pointerType: brnPointerTypeOf(event),
			moved: event.movementX !== 0 || event.movementY !== 0,
			cause: event,
		});
	}

	protected onPointerLeave(event: PointerEvent): void {
		const next = event.relatedTarget;
		const onItem = next instanceof Node && this._store.items().some((item) => item.element.contains(next));
		this._store.send({
			type: 'items-left',
			pointerType: brnPointerTypeOf(event),
			to: onItem ? 'another-item' : 'outside',
			cause: event,
		});
	}
}
