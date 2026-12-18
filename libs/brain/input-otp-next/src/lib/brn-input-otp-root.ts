import {
	afterNextRender,
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	numberAttribute,
	output,
	untracked,
	type OnChanges,
	type SimpleChanges,
} from '@angular/core';
import { brnFocusStaysInside, BrnIds, brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_MEMBERS,
	BrnFormControl,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { injectBrnInputOtpSettings } from './brn-input-otp-config';
import { BrnInputOtpProgram } from './brn-input-otp-program';
import {
	BRN_INPUT_OTP,
	brnInputOtpHandled,
	type BrnInputOtpCompleteDetails,
	type BrnInputOtpContextSettings,
	type BrnInputOtpInvalidDetails,
	type BrnInputOtpRef,
	type BrnInputOtpSlotRef,
} from './brn-input-otp-token';
import type { BrnInputOtpEntryReason } from './model/brn-input-otp-model';
import {
	brnInputOtpNormalize,
	brnInputOtpRootPattern,
	brnInputOtpValidation,
	type BrnInputOtpInputMode,
	type BrnInputOtpNormalize,
	type BrnInputOtpValidationType,
} from './model/brn-input-otp-value';
import { brnInputOtpRootMarks, brnInputOtpValidity, type BrnInputOtpFacts } from './model/brn-input-otp-views';

const ID_PREFIX = 'brn-input-otp-';
const HIDDEN_KEY_PREFIX = 'brn-input-otp-hidden-';

function parseValue(raw: unknown): string {
	if (raw === null || raw === undefined) return '';
	return String(raw);
}

@Directive({
	selector: '[brnInputOtpRoot]',
	exportAs: 'brnInputOtpRoot',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: ID_PREFIX,
			empty: '',
			parse: parseValue,
			equal: (a, b) => a === b,
		}),
		{ provide: BRN_INPUT_OTP, useExisting: forwardRef(() => BrnInputOtpRoot) },
		BrnInputOtpProgram,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnInputOtpProgram },
		{ provide: BRN_FORM_CONTROL_MEMBERS, useExisting: BrnInputOtpProgram },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'readonly', 'required', 'id', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
	],
	host: {
		role: 'group',
		'[attr.id]': 'null',
		'[attr.name]': 'null',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.data-complete]': 'marks().complete',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-readonly]': 'marks().readonly',
		'[attr.data-required]': 'marks().required',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-matches-spartan-invalid]': 'marks().spartanInvalid',
		'[attr.data-hover]': 'marks().hover',
		'[attr.data-press]': 'marks().press',
		'(mousedown)': '_slotPressed($event)',
		'(focusin)': '_slotFocused($event)',
		'(focusout)': '_slotBlurred($event)',
		'(mouseenter)': '_program.send({ type: "pointer-entered" })',
		'(mouseleave)': '_program.send({ type: "pointer-left" })',
		'(pointerdown)': '_program.send({ type: "pointer-pressed" })',
		'(pointerup)': '_program.send({ type: "pointer-released" })',
		'(pointercancel)': '_program.send({ type: "pointer-cancelled" })',
	},
})
export class BrnInputOtpRoot implements BrnInputOtpRef, OnChanges {
	private readonly _control = inject<BrnFormControl<string>>(BrnFormControl, { self: true });
	protected readonly _program = inject(BrnInputOtpProgram);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly length = input.required<number, unknown>({ transform: numberAttribute });
	public readonly validationTypeInput = input<
		BrnInputOtpValidationType | undefined,
		BrnUnset<BrnInputOtpValidationType>
	>(undefined, { alias: 'validationType', transform: brnOptional });
	public readonly normalizeValue = input<BrnInputOtpNormalize | undefined, BrnUnset<BrnInputOtpNormalize>>(undefined, {
		transform: brnOptional,
	});
	public readonly inputModeInput = input<BrnInputOtpInputMode | undefined, BrnUnset<BrnInputOtpInputMode>>(undefined, {
		alias: 'inputMode',
		transform: brnOptional,
	});
	public readonly autoCompleteInput = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'autoComplete',
		transform: brnOptional,
	});
	public readonly autoSubmitInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'autoSubmit',
		transform: brnOptionalBoolean,
	});
	public readonly maskInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'mask',
		transform: brnOptionalBoolean,
	});
	public readonly placeholderInput = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'placeholder',
		transform: brnOptional,
	});
	public readonly autofocus = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});

	public readonly valueComplete = output<string>();
	public readonly valueCompleteDetails = output<BrnInputOtpCompleteDetails>();
	public readonly valueInvalid = output<string>();
	public readonly valueInvalidDetails = output<BrnInputOtpInvalidDetails>();

	public readonly settings = injectBrnInputOtpSettings({
		validationType: this.validationTypeInput,
		autoComplete: this.autoCompleteInput,
		autoSubmit: this.autoSubmitInput,
		mask: this.maskInput,
	});

	public readonly hiddenInputKey = inject(BrnIds).next(HIDDEN_KEY_PREFIX);
	public readonly state = this._program.state;
	public readonly controlId = this._control.controlId;
	public readonly labelableId = this._control.controlId;
	public readonly name = this._control.name;
	public readonly form = this._control.form;
	public readonly disabled = this._control.disabled;
	public readonly readonly = this._control.readonly;
	public readonly required = this._control.required;
	public readonly invalid = this._control.invalid;
	public readonly controlState = this._control.fieldState;
	public readonly autoComplete = this.settings.autoComplete;
	public readonly mask = this.settings.mask;
	public readonly placeholder = computed(() => this.placeholderInput() ?? null);
	public readonly value = computed(() =>
		brnInputOtpNormalize(
			this._control.value(),
			this.length(),
			this.settings.validationType(),
			this.normalizeValue() ?? null,
		),
	);
	public readonly inputMode = computed(
		() => this.inputModeInput() ?? brnInputOtpValidation(this.settings.validationType())?.inputMode ?? null,
	);
	public readonly slotPattern = computed(
		() => brnInputOtpValidation(this.settings.validationType())?.slotPattern ?? null,
	);
	public readonly rootPattern = computed(() => brnInputOtpRootPattern(this.settings.validationType(), this.length()));
	public readonly labelledBy = computed(() => this.ariaLabelledby() ?? this._control.labelId());
	public readonly slotLabelledBy = computed(() =>
		this.ariaLabelledby() === undefined ? this._control.labelId() : null,
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly facts = computed<BrnInputOtpFacts>(() => ({
		value: this.value(),
		length: this.length(),
		disabled: this._control.disabled(),
		readonly: this._control.readonly(),
		required: this._control.required(),
		touched: this._control.touched(),
		dirty: this._control.dirty(),
		validity: brnInputOtpValidity(this._control.valid(), this._control.invalid()),
	}));
	public readonly marks = computed(() => brnInputOtpRootMarks(this.state(), this.facts()));
	public readonly contextSettings = computed<BrnInputOtpContextSettings>(() => ({
		length: this.length(),
		validationType: this.settings.validationType(),
		normalize: this.normalizeValue() ?? null,
		autoSubmit: this.settings.autoSubmit(),
		autofocus: this.autofocus(),
	}));
	public readonly send = this._program.send;
	protected readonly _rendered = afterNextRender(() => {
		this._program.send({ type: 'rendered' });
	});

	ngOnChanges(changes: SimpleChanges<BrnInputOtpRoot>): void {
		if (changes.forceInvalid !== undefined) this._control.forceInvalidChanged(this.forceInvalid());
		if (changes.length !== undefined && !changes.length.firstChange) this._program.send({ type: 'length-changed' });
	}

	protected _slotPressed(event: MouseEvent): void {
		const slot = this._slotOf(event);
		if (slot === null) return;
		const outcome = this._program.send({ type: 'slot-pressed', slot, prevented: event.defaultPrevented });
		if (brnInputOtpHandled(outcome)) event.preventDefault();
	}

	protected _slotFocused(event: FocusEvent): void {
		const slot = this._slotOf(event);
		if (slot !== null) this._program.send({ type: 'slot-focused', slot });
	}

	protected _slotBlurred(event: FocusEvent): void {
		const slot = this._slotOf(event);
		if (slot === null) return;
		const inside = brnFocusStaysInside(this.element, event);
		this._program.send({ type: 'slot-blurred', slot, inside });
	}

	private _slotOf(event: Event): BrnInputOtpSlotRef | null {
		const state = untracked(this.state);
		if (state.kind === 'destroyed') return null;
		return state.slots.find((slot) => slot.element === event.target) ?? null;
	}

	public hiddenInput(): HTMLInputElement | null {
		const owner = CSS.escape(this.hiddenInputKey);
		return this.element.ownerDocument.querySelector<HTMLInputElement>(`input[data-brn-input-otp-hidden="${owner}"]`);
	}

	public focus(): void {
		this._program.send({ type: 'focus-requested' });
	}

	public setValue(value: string): void {
		this._control.setValue(value);
	}

	public invalidReported(value: string, reason: BrnInputOtpEntryReason, event: Event): void {
		this.valueInvalid.emit(value);
		this.valueInvalidDetails.emit({ value, reason, event });
	}

	public completeReported(value: string, reason: BrnInputOtpEntryReason): void {
		this.valueComplete.emit(value);
		this.valueCompleteDetails.emit({ value, reason });
	}
}
