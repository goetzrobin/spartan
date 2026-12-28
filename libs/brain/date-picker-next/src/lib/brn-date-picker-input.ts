import {
	booleanAttribute,
	computed,
	Directive,
	type DoCheck,
	ElementRef,
	inject,
	input,
	isDevMode,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import { brnLabelledBy, brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnReplaceSelectedText } from './brn-date-picker-field-text';
import { BrnDatePickerStore } from './brn-date-picker-store';
import type { BrnDatePickerRequest } from './model/brn-date-picker-text-model';

export const BRN_DATE_PICKER_PARSE_MISSING =
	'BrnDatePickerInput: the text field needs a parse function for your date adapter. ' +
	'The default one makes a JavaScript Date, which only the native adapter understands. ' +
	'Fix: set `parse` on the date picker or in provideBrnDatePickerConfig.';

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
		'[attr.data-valid]': '_store.control.valid() === true && !_store.rejected() ? "" : null',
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
export class BrnDatePickerInput implements OnChanges, OnInit, DoCheck, OnDestroy {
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
	private readonly _element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _unregister = this._store.attach({
		kind: 'input',
		item: { element: this._element, disabled: () => this.disabled() },
	});
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
		ownerRenamed: () => undefined,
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

	ngOnChanges(changes: SimpleChanges<BrnDatePickerInput>): void {
		if (changes.disabled !== undefined && this.disabled()) this._store.send({ type: 'field-disabled' });
	}

	ngOnInit(): void {
		if (isDevMode() && !this._store.values.parses()) throw new Error(BRN_DATE_PICKER_PARSE_MISSING);
		if (isDevMode()) this._store.values.checkEditFormat();
		this._cell.register(this._popover.owner(), this._ownId());
		this._labelled();
	}

	ngDoCheck(): void {
		this._cell.rename(this._ownId(), 'trigger');
		this._labelled();
		if (!this._disabled()) brnReplaceSelectedText(this._element, this._store.text());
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

	private _requested(request: BrnDatePickerRequest, cause: Event): void {
		switch (request.kind) {
			case 'none':
			case 'propose-pick':
			case 'close-after-pick': {
				return;
			}
			case 'open': {
				this._popover.send({ type: 'owner-open', reason: request.reason, trigger: null }, cause);
				return;
			}
			case 'close': {
				this._popover.send({ type: 'owner-close', reason: 'none' }, cause);
				return;
			}
		}
	}

	protected onFocus(): void {
		this._store.send({ type: 'input-focused' });
	}

	protected onInput(): void {
		this._store.send({ type: 'input-edited', text: this._element.value });
	}

	protected onClick(event: MouseEvent): void {
		this._requested(this._store.ask({ type: 'input-pressed' }), event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'ArrowDown') {
			this._requested(this._store.ask({ type: 'arrow-down-pressed', cause: event }), event);
		}
		if (event.key === 'Enter') this._requested(this._store.ask({ type: 'enter-pressed', cause: event }), event);
	}

	protected onBlur(event: FocusEvent): void {
		this._store.send({ type: 'input-blurred', cause: event });
	}
}
