import { isPlatformServer } from '@angular/common';
import {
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
	brnProgram,
	type BrnTextDirection,
	brnTextDirectionOf,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_MEMBERS,
	BrnFormControl,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
	brnFormControlMemberTarget,
	type BrnFormControlOptions,
	brnMergeDescribedBy,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { brnFormatLocaleOf, type BrnLocale } from '@spartan-ng/brain/progress-next';
import { injectBrnSliderSettings } from './brn-slider-config';
import type { BrnSliderThumbElements } from './brn-slider-dom';
import { brnRunSliderCommand, type BrnSliderCommitDetails } from './brn-slider-runner';
import { BRN_SLIDER, type BrnSliderMarks, type BrnSliderRef } from './brn-slider-token';
import type { BrnSliderThumbCollision } from './model/brn-slider-collision';
import {
	BRN_SLIDER_INITIAL,
	type BrnSliderCommand,
	type BrnSliderContext,
	type BrnSliderEvent,
	type BrnSliderResult,
	type BrnSliderState,
	type BrnSliderThumbAlignment,
} from './model/brn-slider-model';
import {
	type BrnSliderNumericValue,
	brnSliderParseValue,
	brnSliderValuesEqual,
	brnSliderValuesOf,
} from './model/brn-slider-numbers';
import { nextBrnSliderState } from './model/brn-slider-steps';
import {
	brnSliderDragging,
	brnSliderIndicatorStyle,
	type BrnSliderLayout,
	brnSliderMark,
} from './model/brn-slider-views';

export const BRN_SLIDER_CONTROL_OPTIONS: BrnFormControlOptions<BrnSliderNumericValue | null> = {
	idPrefix: 'brn-slider-',
	empty: null,
	filled: () => true,
	parse: brnSliderParseValue,
	parseInput: (raw) => (raw === undefined ? undefined : brnSliderParseValue(raw)),
	equal: brnSliderValuesEqual,
};

const INPUT_SUFFIX = '-input';
const LABEL_SUFFIX = '-label';

export const BRN_SLIDER_EMPTY_RANGE =
	'BrnSliderRoot: `max` must be greater than `min`. A slider without a range cannot place its thumbs. Fix: set `max` above `min`.';
const CONTROL_MARK = 'data-brn-slider-control';

function optionalNumber(raw: unknown): number | undefined {
	return raw === null || raw === undefined || raw === '' ? undefined : Number(raw);
}

@Directive({
	selector: '[brnSliderRoot]',
	exportAs: 'brnSliderRoot',
	providers: [
		provideBrnFormControl(BRN_SLIDER_CONTROL_OPTIONS),
		{ provide: BRN_SLIDER, useExisting: forwardRef(() => BrnSliderRoot) },
		{ provide: BRN_FORM_CONTROL_MEMBERS, useExisting: forwardRef(() => BrnSliderRoot) },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
	],
	host: {
		role: 'group',
		'[attr.id]': 'rootId()',
		'[attr.name]': 'null',
		'[attr.disabled]': 'null',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.data-orientation]': 'marks().orientation',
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
	public readonly min = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
	public readonly max = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
	public readonly stepInput = input<number | undefined, unknown>(undefined, {
		alias: 'step',
		transform: optionalNumber,
	});
	public readonly largeStep = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
	public readonly minStepsBetweenValues = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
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
	});

	private readonly _program = brnProgram<
		BrnSliderState,
		BrnSliderEvent<Event>,
		BrnSliderCommand<Event>,
		BrnSliderResult
	>({
		initial: BRN_SLIDER_INITIAL,
		update: (state, event) =>
			nextBrnSliderState(
				state,
				event,
				untracked(() => this._context()),
			),
		run: (command) => {
			brnRunSliderCommand(command, {
				control: this._control,
				valueCommitted: this.valueCommitted,
				valueCommittedDetails: this.valueCommittedDetails,
				lookup: (id) => this._lookup(id),
				inputId: (index) => untracked(this.inputIds)[index] ?? null,
				controlElement: () => this.element.querySelector<HTMLElement>(`[${CONTROL_MARK}]`),
				send: (event) => {
					this._program.send(event);
				},
			});
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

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
	public readonly labelId = computed(() => `${this.rootId()}${LABEL_SUFFIX}`);
	public readonly values = computed(() => brnSliderValuesOf(this.value(), this.settings.min(), this.settings.max()));
	public readonly labelledBy = computed(() => {
		const state = this.state();
		const own = state.kind === 'live' && state.labelled ? this.labelId() : null;
		return this.ariaLabelledby() ?? this._control.labelId() ?? own;
	});
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._control.fieldDescribedBy()),
	);
	public readonly inputIds = computed(() => {
		const state = this.state();
		const thumbs = state.kind === 'live' ? state.thumbs : [];
		if (thumbs.length <= 1 && this.values().length <= 1) return [this.controlId()];
		return thumbs.map((thumb) => `${thumb.id}${INPUT_SUFFIX}`);
	});
	public readonly layout = computed<BrnSliderLayout>(() => {
		const state = this.state();
		return {
			values: this.values(),
			min: this.settings.min(),
			max: this.settings.max(),
			orientation: this.settings.orientation(),
			direction: this._renderDirection(),
			alignment: this.settings.thumbAlignment(),
			thumbs: state.kind === 'live' ? state.thumbs : [],
			controlSize: state.kind === 'live' ? state.controlSize : null,
		};
	});
	public readonly indicatorStyle = computed(() => brnSliderIndicatorStyle(this.layout()));
	public readonly marks = computed<BrnSliderMarks>(() => {
		const state = this.state();
		const valid = this._control.valid();
		return {
			orientation: this.settings.orientation(),
			disabled: brnSliderMark(this.disabled()),
			dragging: brnSliderMark(state.kind === 'live' && brnSliderDragging(state.gesture)),
			touched: brnSliderMark(this._control.touched()),
			dirty: brnSliderMark(this._control.dirty()),
			filled: brnSliderMark(this._control.filled(this.value())),
			focused: brnSliderMark(this._control.focused()),
			valid: brnSliderMark(valid === true),
			invalid: brnSliderMark(this.invalid()),
		};
	});
	private readonly _formatter = computed(() => {
		const locale = brnFormatLocaleOf(this.locale() ?? null, this._server ? 'server' : 'browser');
		const options = this.formatOptions();
		return locale.kind === 'fixed'
			? new Intl.NumberFormat(locale.locale, options)
			: new Intl.NumberFormat(undefined, options);
	});

	ngOnChanges(changes: SimpleChanges<BrnSliderRoot>): void {
		if (changes.min === undefined && changes.max === undefined) return;
		if (isDevMode() && this.settings.max() <= this.settings.min()) console.warn(BRN_SLIDER_EMPTY_RANGE);
	}

	public direction(): BrnTextDirection {
		return this.dir() ?? this._providedDirection?.() ?? brnTextDirectionOf(this.element);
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
		const ids = untracked(this.inputIds);
		const thumbs = state.kind === 'live' ? state.thumbs : [];
		return thumbs.map((thumb, index) => {
			const input = this._lookup(ids[index] ?? '');
			return { thumb: this._lookup(thumb.id), input: input instanceof HTMLInputElement ? input : null };
		});
	}

	public memberInputs(): readonly BrnFormControlMemberInput[] {
		return this.thumbElements().flatMap(({ input }, index) =>
			input === null ? [] : [{ key: String(index), input, target: input }],
		);
	}

	public formValue(): unknown {
		const [value, values] = untracked(() => [this.value(), this.values()] as const);
		return value !== null && typeof value !== 'number' ? values : (values[0] ?? null);
	}

	public focusTarget(form: HTMLFormElement | null): HTMLElement | null {
		return brnFormControlMemberTarget(this.memberInputs(), form);
	}

	private _renderDirection(): BrnTextDirection {
		return this.dir() ?? this._providedDirection?.() ?? 'ltr';
	}

	private _lookup(id: string): HTMLElement | null {
		const root = this.element.getRootNode();
		return root instanceof Document || root instanceof ShadowRoot ? root.getElementById(id) : null;
	}

	private _context(): BrnSliderContext {
		return {
			value: this.value(),
			values: this.values(),
			min: this.settings.min(),
			max: this.settings.max(),
			step: this.settings.step(),
			largeStep: this.settings.largeStep(),
			minStepsBetweenValues: this.settings.minStepsBetweenValues(),
			collision: this.settings.thumbCollisionBehavior(),
			alignment: this.settings.thumbAlignment(),
			direction: this.direction(),
			disabled: this.disabled(),
		};
	}
}
