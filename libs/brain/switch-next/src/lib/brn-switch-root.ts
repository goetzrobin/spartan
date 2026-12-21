import {
	booleanAttribute,
	computed,
	Directive,
	forwardRef,
	inject,
	input,
	numberAttribute,
	type OnChanges,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import {
	BRN_CHECKED_CONTROL,
	BrnFormControl,
	brnLabelledBy,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { injectBrnSwitchSettings } from './brn-switch-config';
import { BrnSwitchProgram } from './brn-switch-program';
import { BRN_SWITCH, type BrnSwitchRef } from './brn-switch-token';
import type { BrnSwitchSize } from './model/brn-switch-model';
import { brnSwitchMarks, brnSwitchSubmission, brnSwitchTabIndex } from './model/brn-switch-views';

const ID_PREFIX = 'brn-switch-';
const HOST_SUFFIX = '-switch';

@Directive({
	selector: '[brnSwitchRoot]',
	exportAs: 'brnSwitchRoot',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: ID_PREFIX, equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
		{ provide: BRN_SWITCH, useExisting: forwardRef(() => BrnSwitchRoot) },
		BrnSwitchProgram,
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
	},
})
export class BrnSwitchRoot implements BrnSwitchRef, OnChanges {
	private readonly _control = inject<BrnFormControl<boolean>>(BrnFormControl, { self: true });
	private readonly _program = inject(BrnSwitchProgram);

	public readonly size = input<BrnSwitchSize>('default');
	public readonly value = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly uncheckedValue = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly toggleOnEnter = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	public readonly settings = injectBrnSwitchSettings(this);
	public readonly tabIndex = input<number, unknown>(0, { transform: numberAttribute });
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

	public readonly checked = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly controlState = this._control.fieldState;
	public readonly labelableId = this._control.controlId;
	public readonly invalid = this._control.invalid;
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._control.labelId()),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly buttonTabIndex = computed(() => brnSwitchTabIndex(this._control.disabled(), this.tabIndex()));
	public readonly marks = computed(() =>
		brnSwitchMarks({
			checked: this.checked(),
			disabled: this._control.disabled(),
			readonly: this._control.readonly(),
			required: this._control.required(),
			touched: this._control.touched(),
			dirty: this._control.dirty(),
			focused: this._control.focused(),
			focusVisible: this._control.focusVisible(),
			invalid: this.invalid(),
		}),
	);
	public readonly submission = computed(() =>
		brnSwitchSubmission({
			checked: this.checked(),
			name: this._control.name(),
			uncheckedValue: this.uncheckedValue() ?? null,
		}),
	);
	protected readonly _hostId = computed(() => `${this._control.controlId()}${HOST_SUFFIX}`);

	ngOnChanges(changes: SimpleChanges<BrnSwitchRoot>): void {
		if (changes.forceInvalid !== undefined) this._control.forceInvalidChanged(this.forceInvalid());
		if (changes.toggleOnEnter !== undefined) {
			this._program.send({
				type: 'toggle-on-enter-input-changed',
				toggleOnEnter: this.settings.toggleOnEnter(),
			});
		}
	}

	public toggle(): void {
		this._program.send({ type: 'toggle-requested', checked: untracked(() => this.checked()) });
	}

	public setChecked(checked: boolean): void {
		this._control.setValue(checked);
	}
}
