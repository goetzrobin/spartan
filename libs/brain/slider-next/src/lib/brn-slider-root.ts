import { isPlatformServer } from '@angular/common';
import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	isDevMode,
	type OnChanges,
	output,
	PLATFORM_ID,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	BRN_TEXT_DIRECTION,
	BrnIds,
	brnOptional,
	type BrnOrientation,
	type BrnTextDirection,
	brnTextDirectionOf,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_MEMBERS,
	BrnFormControl,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
	brnFormControlMemberTarget,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import type { BrnLocale } from '@spartan-ng/brain/progress-next';
import { injectBrnSliderSettings } from './brn-slider-config';
import {
	type BrnSliderAxis,
	brnSliderLookup,
	brnSliderMemberInputs,
	type BrnSliderThumbElements,
	brnSliderThumbElementsOf,
} from './brn-slider-dom';
import { injectBrnSliderThumbFocus } from './brn-slider-focus';
import { BrnSliderGovernor } from './brn-slider-governor';
import { brnSliderRootMarks } from './brn-slider-root-marks';
import {
	BRN_SLIDER_CONTROL_MARK,
	BRN_SLIDER_CONTROL_OPTIONS,
	BRN_SLIDER_EMPTY_RANGE,
	BRN_SLIDER_INPUT_SUFFIX,
	BRN_SLIDER_LABEL_SUFFIX,
	brnSliderFormatter,
	brnSliderOptionalBoolean,
	brnSliderOptionalNumber,
} from './brn-slider-root-options';
import { brnSliderContextOf, brnSliderProgram, brnSliderRenderer } from './brn-slider-root-program';
import type { BrnSliderChangeDetails, BrnSliderCommitDetails } from './brn-slider-runner';
import { BRN_SLIDER, type BrnSliderMarks, type BrnSliderRef } from './brn-slider-token';
import type { BrnSliderThumbCollision } from './model/brn-slider-collision';
import type { BrnSliderRangeDrag, BrnSliderThumbAlignment } from './model/brn-slider-model';
import { type BrnSliderNumericValue, brnSliderValuesOf } from './model/brn-slider-numbers';
import {
	brnSliderFormValue,
	brnSliderIndicatorStyle,
	brnSliderInputIds,
	type BrnSliderLayout,
	brnSliderLayoutOf,
} from './model/brn-slider-views';

@Directive({
	selector: '[brnSliderRoot]',
	exportAs: 'brnSliderRoot',
	providers: [
		provideBrnFormControl(BRN_SLIDER_CONTROL_OPTIONS),
		{ provide: BRN_SLIDER, useExisting: forwardRef(() => BrnSliderRoot) },
		{ provide: BRN_FORM_CONTROL_MEMBERS, useExisting: forwardRef(() => BrnSliderRoot) },
		BrnSliderGovernor,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnSliderGovernor },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'name', 'form'],
			outputs: ['valueChange', 'touched'],
		},
	],
	host: {
		role: 'group',
		'[attr.id]': 'rootId()',
		'[attr.dir]': 'dir() ?? null',
		'[attr.name]': 'null',
		'[attr.disabled]': 'null',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.data-orientation]': 'marks().orientation',
		'[attr.data-inverted]': 'settings.inverted() ? "" : null',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-dragging]': 'marks().dragging',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
	},
})
export class BrnSliderRoot implements BrnSliderRef, BrnFormControlMembers, OnChanges {
	private readonly _control = inject<BrnFormControl<BrnSliderNumericValue | null>>(BrnFormControl, { self: true });
	private readonly _providedDirection = inject(BRN_TEXT_DIRECTION, { optional: true });
	private readonly _server = isPlatformServer(inject(PLATFORM_ID));
	private readonly _generatedId = inject(BrnIds).next('brn-slider-root-');
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly min = input<number | undefined, unknown>(undefined, { transform: brnSliderOptionalNumber });
	public readonly max = input<number | undefined, unknown>(undefined, { transform: brnSliderOptionalNumber });
	public readonly stepInput = input<number | undefined, unknown>(undefined, {
		alias: 'step',
		transform: brnSliderOptionalNumber,
	});
	public readonly largeStep = input<number | undefined, unknown>(undefined, { transform: brnSliderOptionalNumber });
	public readonly minStepsBetweenValues = input<number | undefined, unknown>(undefined, {
		transform: brnSliderOptionalNumber,
	});
	public readonly orientationInput = input<BrnOrientation | undefined, BrnUnset<BrnOrientation>>(undefined, {
		alias: 'orientation',
		transform: brnOptional,
	});
	public readonly thumbAlignment = input<BrnSliderThumbAlignment | undefined, BrnUnset<BrnSliderThumbAlignment>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly thumbCollisionBehavior = input<
		BrnSliderThumbCollision | undefined,
		BrnUnset<BrnSliderThumbCollision>
	>(undefined, { transform: brnOptional });
	public readonly rangeDrag = input<BrnSliderRangeDrag | undefined, BrnUnset<BrnSliderRangeDrag>>(undefined, {
		transform: brnOptional,
	});
	public readonly inverted = input<boolean | undefined, unknown>(undefined, { transform: brnSliderOptionalBoolean });
	public readonly dir = input<BrnTextDirection | undefined, BrnUnset<BrnTextDirection>>(undefined, {
		transform: brnOptional,
	});
	public readonly formatOptions = input<Intl.NumberFormatOptions | undefined, BrnUnset<Intl.NumberFormatOptions>>(
		undefined,
		{ alias: 'format', transform: brnOptional },
	);
	public readonly locale = input<BrnLocale | undefined, BrnUnset<BrnLocale>>(undefined, { transform: brnOptional });
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});

	public readonly valueChangeDetails = output<BrnSliderChangeDetails>();
	public readonly valueCommitted = output<BrnSliderNumericValue>();
	public readonly valueCommittedDetails = output<BrnSliderCommitDetails>();

	public readonly settings = injectBrnSliderSettings({
		min: this.min,
		max: this.max,
		step: this.stepInput,
		largeStep: this.largeStep,
		minStepsBetweenValues: this.minStepsBetweenValues,
		orientation: this.orientationInput,
		thumbAlignment: this.thumbAlignment,
		thumbCollisionBehavior: this.thumbCollisionBehavior,
		rangeDrag: this.rangeDrag,
		inverted: this.inverted,
	});

	private readonly _alive = new AbortController();
	private readonly _program = brnSliderProgram({
		watch: {
			document: this.element.ownerDocument,
			alive: this._alive.signal,
			control: () => this._controlElement(),
			axis: () => this.axis(),
		},
		context: () => brnSliderContextOf(this.settings, this.value(), this.values(), this.direction(), this.disabled()),
		runner: () => ({
			control: this._control,
			valueChangeDetails: this.valueChangeDetails,
			valueCommitted: this.valueCommitted,
			valueCommittedDetails: this.valueCommittedDetails,
			lookup: (id) => brnSliderLookup(this.element, id),
			inputId: (index) => untracked(this.inputIds)[index] ?? null,
			controlElement: () => this._controlElement(),
		}),
	});

	protected readonly _measured = afterNextRender(() => {
		this._program.send({ type: 'direction-measured', direction: brnTextDirectionOf(this.element) });
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._alive.abort();
		this._program.send({ type: 'destroyed' });
	});

	public readonly render = brnSliderRenderer();
	public readonly registerThumbFocus = injectBrnSliderThumbFocus(this._control, this.element);
	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly value = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly name = this._control.name;
	public readonly form = this._control.form;
	public readonly required = this._control.required;
	public readonly invalid = this._control.invalid;
	public readonly controlId = this._control.controlId;
	public readonly rootId = computed(() => this.id() ?? this._generatedId);
	public readonly labelId = computed(() => `${this.rootId()}${BRN_SLIDER_LABEL_SUFFIX}`);
	public readonly values = computed(() => brnSliderValuesOf(this.value(), this.settings.min(), this.settings.max()));
	public readonly labelledBy = computed(() => {
		const state = this.state();
		const own = state.kind === 'live' && state.labelled ? (state.labelId ?? this.labelId()) : null;
		return this.ariaLabelledby() ?? this._control.labelId() ?? own;
	});
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly inputIds = computed(() =>
		brnSliderInputIds(this.state(), this.values().length, this.controlId(), BRN_SLIDER_INPUT_SUFFIX),
	);
	public readonly layout = computed<BrnSliderLayout>(() =>
		brnSliderLayoutOf(this.state(), {
			values: this.values(),
			min: this.settings.min(),
			max: this.settings.max(),
			orientation: this.settings.orientation(),
			direction: this.direction(),
			inverted: this.settings.inverted(),
			alignment: this.settings.thumbAlignment(),
		}),
	);
	public readonly indicatorStyle = computed(() => brnSliderIndicatorStyle(this.layout()));
	public readonly marks = computed<BrnSliderMarks>(() =>
		brnSliderRootMarks(this._control, this.state(), this.settings.orientation()),
	);
	private readonly _formatter = computed(() =>
		brnSliderFormatter(this.locale() ?? null, this.formatOptions(), this._server),
	);

	ngOnChanges(changes: SimpleChanges<BrnSliderRoot>): void {
		if (changes.min === undefined && changes.max === undefined) return;
		if (isDevMode() && this.settings.max() <= this.settings.min()) console.warn(BRN_SLIDER_EMPTY_RANGE);
	}

	public direction(): BrnTextDirection {
		const state = this.state();
		const measured = state.kind === 'live' ? state.direction : null;
		return this.dir() ?? this._providedDirection?.() ?? measured ?? 'ltr';
	}

	public axis(): BrnSliderAxis {
		const { orientation, inverted } = this.settings;
		return untracked(() => ({ orientation: orientation(), direction: this.direction(), inverted: inverted() }));
	}

	public format(value: number): string {
		return this._formatter().format(value);
	}

	public formatGiven(): boolean {
		return this.formatOptions() !== undefined;
	}

	public setValue(value: BrnSliderNumericValue | null): void {
		this._control.setValue(value);
	}

	public thumbElements(): readonly BrnSliderThumbElements[] {
		const state = untracked(this.state);
		return brnSliderThumbElementsOf(this.element, state.kind === 'live' ? state.thumbs : [], untracked(this.inputIds));
	}

	public memberInputs(): readonly BrnFormControlMemberInput[] {
		return brnSliderMemberInputs(this.thumbElements());
	}

	public formValue(): unknown {
		return untracked(() => brnSliderFormValue(this.value(), this.values()));
	}

	public focusTarget(form: HTMLFormElement | null): HTMLElement | null {
		return brnFormControlMemberTarget(this.memberInputs(), form);
	}

	private _controlElement(): HTMLElement | null {
		return this.element.querySelector<HTMLElement>(`[${BRN_SLIDER_CONTROL_MARK}]`);
	}
}
