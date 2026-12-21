import { computed, Directive, forwardRef, inject, input, type OnChanges, type SimpleChanges } from '@angular/core';
import { brnOptional } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_MEMBERS,
	BRN_VALUES_CONTROL,
	BrnFormControl,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { BrnCheckboxGroupProgram } from './brn-checkbox-group-program';
import { BRN_CHECKBOX_GROUP, type BrnCheckboxGroupRef } from './brn-checkbox-token';
import {
	brnCheckboxGroupControls,
	brnCheckboxGroupMarks,
	brnCheckboxGroupParent,
} from './model/brn-checkbox-group-views';

const ID_PREFIX = 'brn-checkbox-group-';
const NO_VALUES: readonly string[] = [];

@Directive({
	selector: '[brnCheckboxGroup],brn-checkbox-group',
	exportAs: 'brnCheckboxGroup',
	providers: [
		provideBrnFormControl<readonly string[]>({
			idPrefix: ID_PREFIX,
			equalProposal: 'refused',
			labelTarget: false,
			...BRN_VALUES_CONTROL,
		}),
		{ provide: BRN_CHECKBOX_GROUP, useExisting: forwardRef(() => BrnCheckboxGroup) },
		BrnCheckboxGroupProgram,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnCheckboxGroupProgram },
		{ provide: BRN_FORM_CONTROL_MEMBERS, useExisting: BrnCheckboxGroupProgram },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'id'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
	],
	host: {
		role: 'group',
		'[attr.id]': '_control.id()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'[attr.data-invalid]': 'marks().invalid',
	},
})
export class BrnCheckboxGroup implements BrnCheckboxGroupRef, OnChanges {
	protected readonly _control = inject<BrnFormControl<readonly string[]>>(BrnFormControl, { self: true });
	private readonly _program = inject(BrnCheckboxGroupProgram, { self: true });

	public readonly allValues = input<readonly string[] | undefined, readonly string[] | null | undefined>(undefined, {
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
	public readonly filled = computed(() => this.value().length > 0);
	public readonly parent = computed(() => brnCheckboxGroupParent(this.value(), this.allValues() ?? NO_VALUES));
	public readonly controls = computed(() =>
		brnCheckboxGroupControls(this.allValues() ?? NO_VALUES, this._program.members()),
	);
	public readonly labelledBy = computed(() => this.ariaLabelledby() ?? this._control.labelId());
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly marks = computed(() =>
		brnCheckboxGroupMarks({
			disabled: this.disabled(),
			touched: this._control.touched(),
			dirty: this._control.dirty(),
			filled: this.filled(),
			focused: this._control.focused(),
			invalid: this._control.invalid(),
		}),
	);

	ngOnChanges(changes: SimpleChanges<BrnCheckboxGroup>): void {
		if (changes.allValues !== undefined) this._program.send({ type: 'display-changed' });
	}

	public setValue(value: readonly string[]): void {
		this._control.setValue(value);
	}
}
