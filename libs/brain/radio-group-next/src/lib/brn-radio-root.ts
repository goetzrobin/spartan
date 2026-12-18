import {
	booleanAttribute,
	computed,
	DestroyRef,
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
import { BrnIds, brnOptional } from '@spartan-ng/brain/core';
import {
	BRN_FIELD_ITEM,
	BRN_LABELABLE,
	type BrnFieldWatcher,
	brnLabelableDescribedBy,
} from '@spartan-ng/brain/field-next';
import { type BrnFormControlMemberInput, brnLabelledBy } from '@spartan-ng/brain/form-control-next';
import { brnRadioInput } from './brn-radio-group-dom';
import { BRN_RADIO, BRN_RADIO_GROUP, type BrnRadioRef, brnRadioValuesEqual } from './brn-radio-group-token';
import { BrnRadioProgram } from './brn-radio-program';
import { brnRadioDisabled } from './model/brn-radio-model';
import {
	type BrnRadioControlFacts,
	brnRadioMarks,
	brnRadioSerializedValue,
	brnRadioStandaloneChecked,
} from './model/brn-radio-views';

const ID_PREFIX = 'brn-radio-';
const HOST_SUFFIX = '-radio';
const NO_IDS: readonly string[] = [];

const STANDALONE: BrnRadioControlFacts = {
	disabled: false,
	readonly: false,
	required: false,
	touched: false,
	dirty: false,
	filled: false,
	focused: false,
	focusVisible: false,
	validity: 'none',
};

@Directive({
	selector: '[brnRadioRoot]',
	exportAs: 'brnRadioRoot',
	providers: [{ provide: BRN_RADIO, useExisting: forwardRef(() => BrnRadioRoot) }, BrnRadioProgram],
	host: {
		'[attr.id]': '_hostId()',
		'[attr.aria-label]': 'null',
		'[attr.aria-labelledby]': 'null',
		'[attr.aria-describedby]': 'null',
		'[attr.tabindex]': 'null',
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
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-matches-spartan-invalid]': 'marks().spartanInvalid',
	},
})
export class BrnRadioRoot<T = unknown> implements BrnRadioRef, OnChanges, OnInit {
	private readonly _group = inject(BRN_RADIO_GROUP, { optional: true });
	private readonly _item = inject(BRN_FIELD_ITEM, { optional: true });
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _program = inject(BrnRadioProgram, { self: true });
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _itemWatcher: BrnFieldWatcher = {
		disabledChanged: (disabled) => {
			this._program.send({ type: 'item-disabled-changed', disabled });
		},
	};
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._item?.unwatch(this._itemWatcher);
		this._group?.send({ type: 'radio-removed', radio: this });
	});
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);

	public readonly value = input.required<T>();
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly readonlyInput = input<boolean, unknown>(false, { alias: 'readonly', transform: booleanAttribute });
	public readonly requiredInput = input<boolean, unknown>(false, { alias: 'required', transform: booleanAttribute });
	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly tabIndex = input<number | undefined, unknown>(undefined, {
		transform: (raw) => (raw === null || raw === undefined ? undefined : numberAttribute(raw)),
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

	public readonly buttonId = computed(() => this.id() ?? this._generatedId);
	public readonly checked = computed(() => {
		const group = this._group;
		if (group === null) return brnRadioStandaloneChecked(this.value());
		return brnRadioValuesEqual(group.value(), this.value(), group.compareWith());
	});
	private readonly _ownDisabled = computed(() => (this._group?.disabled() ?? false) || this.disabledInput());
	public readonly disabled = computed(() => brnRadioDisabled(this._program.state()));
	public readonly readonly = computed(() => (this._group?.readonly() ?? false) || this.readonlyInput());
	public readonly required = computed(() => (this._group?.required() ?? false) || this.requiredInput());
	public readonly blocked = computed(() => this.disabled() || this.readonly());
	public readonly serializedValue = computed(() => brnRadioSerializedValue(this.value()));
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, null),
	);
	public readonly describedBy = computed(() =>
		brnLabelableDescribedBy(this.ariaDescribedby() ?? null, NO_IDS, this._labelable?.messageIds() ?? NO_IDS),
	);
	public readonly marks = computed(() =>
		brnRadioMarks(this.checked(), {
			...(this._group?.facts() ?? STANDALONE),
			disabled: this.disabled(),
			readonly: this.readonly(),
			required: this.required(),
		}),
	);
	protected readonly _hostId = computed(() => `${this.buttonId()}${HOST_SUFFIX}`);

	ngOnChanges(changes: SimpleChanges<BrnRadioRoot<T>>): void {
		if (changes.value !== undefined || changes.disabledInput !== undefined) this.displayChanged();
		if (changes.id !== undefined && !changes.id.firstChange) this._program.send({ type: 'id-changed' });
	}

	ngOnInit(): void {
		this._group?.send({ type: 'radio-added', radio: this });
		this._item?.watch(this._itemWatcher);
		this._program.send({ type: 'initialised', checked: this.checked(), disabled: this._ownDisabled() });
	}

	public memberInput(): BrnFormControlMemberInput | null {
		const input = brnRadioInput(this._element);
		if (input === null) return null;
		const key = untracked(this.buttonId);
		return { key, input, target: this._element.ownerDocument.getElementById(key) };
	}

	public displayChanged(): void {
		this._program.send({
			type: 'display-changed',
			checked: untracked(() => this.checked()),
			disabled: untracked(() => this._ownDisabled()),
		});
	}
}
