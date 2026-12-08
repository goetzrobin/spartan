import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	numberAttribute,
	untracked,
} from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_CHECKED_CONTROL,
	BrnFormControl,
	brnLabelledBy,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { BRN_SWITCH, BRN_SWITCH_CONFIG, type BrnSwitchRef } from './brn-switch-token';
import {
	BRN_SWITCH_INITIAL_STATE,
	type BrnSwitchCommand,
	type BrnSwitchEvent,
	type BrnSwitchResult,
	type BrnSwitchSize,
	type BrnSwitchState,
} from './model/brn-switch-model';
import { nextBrnSwitchState } from './model/brn-switch-steps';
import { brnSwitchMarks, brnSwitchSubmission, brnSwitchTabIndex } from './model/brn-switch-views';

const ID_PREFIX = 'brn-switch-';
const HOST_SUFFIX = '-switch';

@Directive({
	selector: '[brnSwitchRoot]',
	exportAs: 'brnSwitchRoot',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: ID_PREFIX, ...BRN_CHECKED_CONTROL }),
		{ provide: BRN_SWITCH, useExisting: forwardRef(() => BrnSwitchRoot) },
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
		'[attr.data-state]': 'marks().state',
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
export class BrnSwitchRoot implements BrnSwitchRef {
	private readonly _control = inject<BrnFormControl<boolean>>(BrnFormControl, { self: true });
	private readonly _config = inject(BRN_SWITCH_CONFIG);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly size = input<BrnSwitchSize>('default');
	public readonly value = input<string | null>(null);
	public readonly uncheckedValue = input<string | null>(null);
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly toggleOnEnter = input<boolean | undefined, unknown>(undefined, {
		transform: (raw) => (raw === undefined ? undefined : booleanAttribute(raw)),
	});
	public readonly tabIndex = input<number, unknown>(0, { transform: numberAttribute });
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
	public readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

	protected readonly _program = brnProgram<
		BrnSwitchState,
		BrnSwitchEvent<Event>,
		BrnSwitchCommand<Event>,
		BrnSwitchResult
	>({
		initial: BRN_SWITCH_INITIAL_STATE,
		update: (state, event) =>
			nextBrnSwitchState(state, event, {
				checked: untracked(() => this.checked()),
				toggleOnEnter: untracked(() => this.toggleOnEnter()) ?? this._config.toggleOnEnter,
			}),
		run: (command) => {
			this._control.propose(command.checked, command.cause);
		},
	});

	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly checked = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly controlState = this._control.fieldState;
	public readonly labelableId = this._control.controlId;
	public readonly invalid = computed(() => this.forceInvalid() || this._control.invalid());
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel(), this.ariaLabelledby(), this._control.labelId()),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby(), this._control.fieldDescribedBy()),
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
			uncheckedValue: this.uncheckedValue(),
		}),
	);
	protected readonly _hostId = computed(() => `${this._control.controlId()}${HOST_SUFFIX}`);

	public toggle(): void {
		this._program.send({ type: 'toggle-requested' });
	}

	public setChecked(checked: boolean): void {
		this._control.setValue(checked);
	}
}
