import {
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type SimpleChanges,
} from '@angular/core';
import { BrnCompositeRoot, provideBrnCompositeConfig } from '@spartan-ng/brain/composite-next';
import { brnFocusStaysInside, brnOptional, type BrnOrientation } from '@spartan-ng/brain/core';
import { BRN_FIELDSET } from '@spartan-ng/brain/field-next';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_MEMBERS,
	BRN_FORM_CONTROL_OPTIONS,
	BrnFormControl,
	brnLabelledBy,
	brnMergeDescribedBy,
} from '@spartan-ng/brain/form-control-next';
import { BrnRadioGroupProgram } from './brn-radio-group-program';
import {
	BRN_RADIO_DEFAULT_COMPARE,
	BRN_RADIO_GROUP,
	type BrnRadioCompareWith,
	brnRadioGroupControlOptions,
	type BrnRadioGroupRef,
} from './brn-radio-group-token';
import {
	type BrnRadioControlFacts,
	brnRadioGroupFilled,
	brnRadioGroupMarks,
	brnRadioValidity,
} from './model/brn-radio-views';

const MODIFIER_KEYS = ['Shift'] as const;

@Directive({
	selector: '[brnRadioGroup]',
	exportAs: 'brnRadioGroup',
	providers: [
		{ provide: BRN_FORM_CONTROL_OPTIONS, useFactory: brnRadioGroupControlOptions },
		{ provide: BRN_RADIO_GROUP, useExisting: forwardRef(() => BrnRadioGroup) },
		provideBrnCompositeConfig(() => {
			const group = inject(BrnRadioGroup);
			return {
				orientation: () => group.orientation() ?? 'both',
				disabled: () => group.disabled(),
				loopFocus: () => true,
				enableHomeAndEndKeys: () => false,
				modifierKeys: () => MODIFIER_KEYS,
			};
		}),
		BrnRadioGroupProgram,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnRadioGroupProgram },
		{ provide: BRN_FORM_CONTROL_MEMBERS, useExisting: BrnRadioGroupProgram },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'readonly', 'required', 'id', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
		{ directive: BrnCompositeRoot, inputs: ['dir'] },
	],
	host: {
		role: 'radiogroup',
		'[attr.id]': '_control.controlId()',
		'[attr.name]': 'null',
		'[attr.aria-required]': '_control.required() ? "true" : null',
		'[attr.aria-disabled]': '_control.disabled() ? "true" : null',
		'[attr.aria-readonly]': '_control.readonly() ? "true" : null',
		'[attr.aria-orientation]': 'orientation()',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.data-orientation]': 'orientation()',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-readonly]': 'marks().readonly',
		'[attr.data-required]': 'marks().required',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'[attr.data-focus-visible]': 'marks().focusVisible',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-matches-spartan-invalid]': 'marks().spartanInvalid',
		'(focusout)': '_focusedOut($event)',
	},
})
export class BrnRadioGroup<T = unknown> implements BrnRadioGroupRef, OnChanges {
	protected readonly _control = inject<BrnFormControl<T | undefined>>(BrnFormControl, { self: true });
	private readonly _program = inject(BrnRadioGroupProgram);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _fieldset = inject(BRN_FIELDSET, { optional: true });

	public readonly orientation = input<BrnOrientation | undefined, BrnOrientation | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly compareWith = input<BrnRadioCompareWith<T>>(BRN_RADIO_DEFAULT_COMPARE);
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (raw) => (raw === '' || raw === undefined || raw === null ? undefined : booleanAttribute(raw)),
	});
	public readonly ariaLabel = input<string | undefined, string | null | undefined>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, string | null | undefined>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, string | null | undefined>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});

	public readonly value = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly readonly = this._control.readonly;
	public readonly required = this._control.required;
	public readonly name = this._control.name;
	public readonly form = this._control.form;
	public readonly controlState = this._control.fieldState;
	public readonly fieldDescribedBy = this._control.fieldDescribedBy;
	public readonly send = this._program.send;
	public readonly invalid = computed(() => this.ariaInvalid() ?? this._control.invalid());
	public readonly labelledBy = computed(() =>
		brnLabelledBy(
			this.ariaLabel() ?? null,
			this.ariaLabelledby() ?? null,
			this._control.labelId() ?? this._fieldset?.legendId() ?? null,
		),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly facts = computed<BrnRadioControlFacts>(() => ({
		disabled: this._control.disabled(),
		readonly: this._control.readonly(),
		required: this._control.required(),
		touched: this._control.touched(),
		dirty: this._control.dirty(),
		filled: brnRadioGroupFilled(this._control.value()),
		focused: this._control.focused(),
		focusVisible: this._control.focusVisible(),
		validity: brnRadioValidity(this._control.valid(), this.invalid()),
	}));
	public readonly marks = computed(() => brnRadioGroupMarks(this.facts()));

	ngOnChanges(changes: SimpleChanges<BrnRadioGroup<T>>): void {
		if (changes.compareWith !== undefined) this._program.send({ type: 'display-changed' });
	}

	public select(value: T): void {
		this._program.send({ type: 'select-requested', value });
	}

	public setValue(value: T | undefined): void {
		this._control.setValue(value);
	}

	protected _focusedOut(event: FocusEvent): void {
		if (brnFocusStaysInside(this._element, event)) return;
		this._program.send({ type: 'focus-left' });
	}
}
