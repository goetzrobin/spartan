import {
	booleanAttribute,
	computed,
	Directive,
	type DoCheck,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { brnLabelledBy, brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnDatePickerStore } from './brn-date-picker-store';

@Directive({
	selector: 'button[brnDatePickerTrigger]',
	exportAs: 'brnDatePickerTrigger',
	host: {
		type: 'button',
		'aria-haspopup': 'dialog',
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _popover.contentId() : null',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-pressed]': '_active() ? "" : null',
		'[attr.data-placeholder]': '_store.placeholder() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-touched]': '_store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_store.control.dirty() ? "" : null',
		'[attr.data-invalid]': '_store.control.invalid() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_store.control.invalid() ? "true" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnDatePickerTrigger implements OnInit, DoCheck, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	protected readonly _store = inject(BrnDatePickerStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _cell = new BrnPopoverTriggerCell({
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _active = this._popover.isOpen;
	private readonly _ownId = computed(() => {
		const controlId = this._store.control.controlId();
		return toBrnTriggerId(this.id() ?? (this._store.hasInput() ? `${controlId}-trigger` : controlId));
	});
	public readonly triggerId = computed(() => this._cell.id() ?? this._ownId());
	public readonly invalid = computed(
		() => !this._store.hasInput() && (this.ariaInvalid() ?? this._store.control.invalid()),
	);
	public readonly labelledBy = computed(() =>
		brnLabelledBy(
			this.ariaLabel() ?? null,
			this.ariaLabelledby() ?? null,
			this._store.hasInput() ? null : this._store.control.labelId(),
		),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(
			this.ariaDescribedby() ?? null,
			this._store.hasInput() ? null : this._store.control.fieldDescribedBy(),
		),
	);

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), this._ownId());
	}

	ngDoCheck(): void {
		this._cell.rename(this._ownId());
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pointerDown(event);
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate' }, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Tab' || !this._active()) return;
		event.preventDefault();
		this._popover.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-trigger' : 'after-trigger' }, event);
	}
}
