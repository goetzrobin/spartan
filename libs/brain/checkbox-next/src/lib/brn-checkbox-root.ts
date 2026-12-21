import {
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	numberAttribute,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnFocusStaysInside, brnOptional } from '@spartan-ng/brain/core';
import {
	BRN_CHECKED_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	BrnFormControl,
	brnLabelledBy,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { BrnCheckboxMembership } from './brn-checkbox-membership';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { BRN_CHECKBOX, type BrnCheckboxRef } from './brn-checkbox-token';
import {
	brnCheckboxAriaChecked,
	brnCheckboxGroupValue,
	brnCheckboxInputValue,
	brnCheckboxMarks,
	brnCheckboxShown,
	brnCheckboxSubmission,
	brnCheckboxTabIndex,
} from './model/brn-checkbox-views';

const ID_PREFIX = 'brn-checkbox-';
const HOST_SUFFIX = '-checkbox';

@Directive({
	selector: '[brnCheckboxRoot]',
	exportAs: 'brnCheckboxRoot',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: ID_PREFIX, equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
		{ provide: BRN_CHECKBOX, useExisting: forwardRef(() => BrnCheckboxRoot) },
		BrnCheckboxMembership,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnCheckboxMembership },
		BrnCheckboxProgram,
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: [
				'value: checked',
				'defaultValue: defaultChecked',
				'disabled',
				'readonly',
				'required',
				'id',
				'name',
				'form',
			],
			outputs: ['valueChange: checkedChange', 'valueChangeDetails: checkedChangeDetails', 'touched'],
		},
	],
	host: {
		'[attr.id]': '_hostId()',
		'[attr.name]': 'null',
		'[attr.aria-label]': 'null',
		'[attr.aria-labelledby]': 'null',
		'[attr.aria-describedby]': 'null',
		'[attr.data-checked]': 'marks().checked',
		'[attr.data-unchecked]': 'marks().unchecked',
		'[attr.data-indeterminate]': 'marks().indeterminate',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-readonly]': 'marks().readonly',
		'[attr.data-required]': 'marks().required',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'[attr.data-focus-visible]': 'marks().focusVisible',
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-matches-spartan-invalid]': 'marks().spartanInvalid',
		'(focusin)': '_focusedIn()',
		'(focusout)': '_focusedOut($event)',
	},
})
export class BrnCheckboxRoot implements BrnCheckboxRef, OnChanges, OnInit {
	private readonly _control = inject<BrnFormControl<boolean>>(BrnFormControl, { self: true });
	private readonly _membership = inject(BrnCheckboxMembership, { self: true });
	private readonly _program = inject(BrnCheckboxProgram);

	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly indeterminateInput = input<boolean, unknown>(false, {
		alias: 'indeterminate',
		transform: booleanAttribute,
	});
	public readonly parent = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly value = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly uncheckedValue = input<string | undefined, string | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly tabIndex = input<number, unknown>(0, { transform: numberAttribute });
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

	public readonly checked = this._control.value;
	public readonly isChecked = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly controlState = this._control.fieldState;
	public readonly labelableId = this._control.controlId;
	public readonly role = this._membership.role;
	public readonly controls = this._membership.controls;
	public readonly groupValue = computed(() => brnCheckboxGroupValue(this.value() ?? null, this._control.name()));
	public readonly forcedIndeterminate = this.indeterminateInput;
	public readonly indeterminate = computed(() => this.indeterminateInput() || this._membership.mixed());
	public readonly shown = computed(() => brnCheckboxShown(this.checked(), this.indeterminate()));
	public readonly ariaChecked = computed(() => brnCheckboxAriaChecked(this.checked(), this.indeterminate()));
	public readonly invalid = this._control.invalid;
	public readonly spartanInvalid = this.invalid;
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._control.labelId()),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly buttonTabIndex = computed(() => brnCheckboxTabIndex(this._control.disabled(), this.tabIndex()));
	public readonly inputValue = computed(() =>
		brnCheckboxInputValue(this.value() ?? null, this._membership.grouped, this.checked()),
	);
	public readonly marks = computed(() =>
		brnCheckboxMarks({
			checked: this.checked(),
			indeterminate: this.indeterminate(),
			disabled: this._control.disabled(),
			readonly: this._control.readonly(),
			required: this._control.required(),
			touched: this._control.touched(),
			dirty: this._control.dirty(),
			filled: this._membership.filled(this.checked()),
			focused: this._control.focused(),
			focusVisible: this._control.focusVisible(),
			valid: this._control.valid(),
			invalid: this.invalid(),
		}),
	);
	public readonly submission = computed(() =>
		brnCheckboxSubmission({
			checked: this.checked(),
			role: this.role(),
			grouped: this._membership.grouped,
			name: this._control.name(),
			uncheckedValue: this.uncheckedValue() ?? null,
		}),
	);
	protected readonly _hostId = computed(() => `${this._control.controlId()}${HOST_SUFFIX}`);

	ngOnChanges(changes: SimpleChanges<BrnCheckboxRoot>): void {
		if (changes.forceInvalid !== undefined) this._control.forceInvalidChanged(this.forceInvalid());
		if (changes.indeterminateInput !== undefined || changes.parent !== undefined || changes.value !== undefined) {
			this._program.send({ type: 'display-changed' });
		}
	}

	ngOnInit(): void {
		this._membership.joined();
	}

	public toggle(): void {
		this._program.send({ type: 'toggle-requested', checked: untracked(() => this._control.value()) });
	}

	public setChecked(checked: boolean): void {
		this._control.setValue(checked);
	}

	protected _focusedIn(): void {
		this._membership.focused();
	}

	protected _focusedOut(event: FocusEvent): void {
		if (!brnFocusStaysInside(this.element, event)) this._membership.blurred();
	}
}
