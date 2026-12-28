import {
	type AfterViewChecked,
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
import { brnDefaultButtonType, BrnIds, brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import { brnLabelledBy, brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnKeepDatePickerAttributes } from './brn-date-picker-attributes';
import { BrnDatePickerStore } from './brn-date-picker-store';

interface BrnDatePickerTriggerField {
	readonly labelledBy: string | null;
	readonly describedBy: string | null;
	readonly invalid: boolean;
}

const NO_FIELD: BrnDatePickerTriggerField = { labelledBy: null, describedBy: null, invalid: false };

@Directive({
	selector: 'button[brnDatePickerTrigger]',
	exportAs: 'brnDatePickerTrigger',
	host: {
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
		'[attr.data-matches-spartan-invalid]': '_shownInvalid() ? "true" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnDatePickerTrigger implements OnInit, DoCheck, AfterViewChecked, OnDestroy {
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
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _laterId = this._store.hasTrigger() ? inject(BrnIds).next('brn-date-picker-trigger-') : null;
	private readonly _unregister = this._store.attach({
		kind: 'trigger',
		item: { element: this._element, disabled: () => this.disabled() },
	});
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _active = this._popover.isOpen;
	private readonly _ownId = computed(() => {
		const controlId = this._store.control.controlId();
		return toBrnTriggerId(this.id() ?? this._laterId ?? (this._store.hasField() ? `${controlId}-trigger` : controlId));
	});
	public readonly triggerId = computed(() => this._cell.id() ?? this._ownId());
	private readonly _field = computed<BrnDatePickerTriggerField>(() => {
		switch (this._store.triggerRole()) {
			case 'the-control': {
				const label = this._store.control.labelId();
				return {
					labelledBy: label === null ? null : [label, ...this._store.valueIds()].join(' '),
					describedBy: this._store.control.fieldDescribedBy(),
					invalid: this._store.control.invalid(),
				};
			}
			case 'beside-the-field': {
				return NO_FIELD;
			}
		}
	});
	public readonly invalid = computed(() => this.ariaInvalid() ?? this._field().invalid);
	protected readonly _shownInvalid = computed(() => this._field().invalid || this.ariaInvalid() === true);
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._field().labelledBy),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._field().describedBy),
	);

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), this._ownId());
		this._labelled();
	}

	ngDoCheck(): void {
		this._cell.rename(this._ownId());
		this._labelled();
	}

	ngAfterViewChecked(): void {
		brnKeepDatePickerAttributes(this._element, { disabled: this._disabled(), tabindex: null });
	}

	ngOnDestroy(): void {
		const { labelSource } = this._store;
		if (this._store.takesLabel(this._element)) {
			this._labelable?.send({ type: 'control-id-unregistered', source: labelSource });
		}
		this._cell.unregister();
		this._unregister();
	}

	private _labelled(): void {
		if (!this._store.takesLabel(this._element)) return;
		this._labelable?.send({ type: 'control-id-registered', source: this._store.labelSource, id: this._ownId() });
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pointerDown(event);
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' }, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Tab' || !this._active()) return;
		event.preventDefault();
		this._popover.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-trigger' : 'after-trigger' }, event);
	}
}
