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
	selector: 'input[brnDatePickerInput]',
	exportAs: 'brnDatePickerInput',
	host: {
		autocomplete: 'off',
		'[id]': 'inputId()',
		'[value]': '_store.text()',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-touched]': '_store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_store.control.dirty() ? "" : null',
		'[attr.data-filled]': '_store.text() === "" ? null : ""',
		'[attr.data-focused]': '_store.control.focused() ? "" : null',
		'[attr.data-invalid]': '_store.control.invalid() ? "" : null',
		'[attr.data-valid]': '_store.control.valid() === true ? "" : null',
		'[attr.data-rejected]': '_store.rejected() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_shownInvalid() ? "true" : null',
		'[disabled]': '_disabled()',
		'[readOnly]': '_store.control.readonly()',
		'[required]': '_store.control.required()',
		'(focus)': 'onFocus()',
		'(input)': 'onInput()',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
		'(blur)': 'onBlur($event)',
	},
})
export class BrnDatePickerInput implements OnInit, DoCheck, OnDestroy {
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
	private readonly _element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _unregister = this._store.registerInput(this._element);
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	private readonly _ownId = computed(() => toBrnTriggerId(this.id() ?? this._store.control.controlId()));
	public readonly inputId = computed(() => this._cell.id() ?? this._ownId());
	private readonly _wrong = computed(() => this._store.control.invalid() || this._store.rejected());
	public readonly invalid = computed(() => this.ariaInvalid() ?? this._wrong());
	protected readonly _shownInvalid = computed(() => this._wrong() || this.ariaInvalid() === true);
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._store.control.labelId()),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._store.control.fieldDescribedBy()),
	);

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), this._ownId());
		this._store.labelTargets(this._ownId());
	}

	ngDoCheck(): void {
		this._cell.rename(this._ownId());
		this._store.labelTargets(this._ownId());
	}

	ngOnDestroy(): void {
		this._cell.unregister();
		this._unregister();
		this._store.labelTargetGone();
	}

	protected onFocus(): void {
		this._store.send({ type: 'input-focused' });
	}

	protected onInput(): void {
		this._store.send({ type: 'input-edited', text: this._element.value });
	}

	protected onClick(event: MouseEvent): void {
		this._store.send({ type: 'input-pressed', cause: event });
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'ArrowDown') this._store.send({ type: 'arrow-down-pressed', cause: event });
		if (event.key === 'Enter') this._store.send({ type: 'enter-pressed', cause: event });
	}

	protected onBlur(event: FocusEvent): void {
		this._store.send({ type: 'input-blurred', cause: event });
	}
}
