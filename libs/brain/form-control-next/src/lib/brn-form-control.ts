import { isPlatformBrowser } from '@angular/common';
import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	forwardRef,
	HostAttributeToken,
	inject,
	Injector,
	input,
	type OnChanges,
	type OnInit,
	output,
	PLATFORM_ID,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { BrnIds, brnProgram } from '@spartan-ng/brain/core';
import { BrnFieldA11yService, BrnFieldControl, BrnLabelable } from '@spartan-ng/brain/field';
import { brnFocusIsVisible, brnFocusStaysInside } from './brn-form-control-dom';
import { brnRunFormControlCommand } from './brn-form-control-runner';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_LINK,
	BRN_FORM_CONTROL_OPTIONS,
	type BrnFormControlChangeDetails,
	type BrnFormControlChangeFn,
	type BrnFormControlLink,
	type BrnFormControlOptions,
	type BrnFormControlProgramCommand,
	type BrnFormControlProgramEvent,
	type BrnFormControlProgramState,
	type BrnFormControlRef,
	type BrnFormControlTouchFn,
} from './brn-form-control-token';
import {
	BRN_FORM_CONTROL_NO_UPSTREAM,
	type BrnFormControlResult,
	type BrnFormControlUpstream,
	brnInitialFormControlState,
} from './model/brn-form-control-model';
import { nextBrnFormControlState } from './model/brn-form-control-steps';
import {
	brnFormControlDirtyWith,
	brnFormControlDisabled,
	brnFormControlFocused,
	brnFormControlFocusVisible,
	brnFormControlLabelId,
	brnFormControlReadonly,
	brnFormControlShownValue,
	brnFormControlTouched,
} from './model/brn-form-control-views';

const REQUIRED_ATTRIBUTE = 'required';

@Directive({
	selector: '[brnFormControl]',
	exportAs: 'brnFormControl',
	providers: [
		{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BrnFormControl), multi: true },
		{ provide: BRN_FORM_CONTROL, useExisting: forwardRef(() => BrnFormControl) },
		{ provide: BrnLabelable, useExisting: forwardRef(() => BrnFormControl) },
	],
	hostDirectives: [BrnFieldControl],
	host: {
		'(focusin)': '_focusedIn($event)',
		'(focusout)': '_focusedOut($event)',
	},
})
export class BrnFormControl<Value> implements BrnFormControlRef<Value>, ControlValueAccessor, OnChanges, OnInit {
	private readonly _options = inject(BRN_FORM_CONTROL_OPTIONS) as BrnFormControlOptions<Value>;
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _injector = inject(Injector);
	private readonly _browser = isPlatformBrowser(inject(PLATFORM_ID));
	private readonly _field = inject(BrnFieldControl, { self: true });
	private readonly _a11y = inject(BrnFieldA11yService, { optional: true });
	private readonly _link = inject(BRN_FORM_CONTROL_LINK, {
		optional: true,
		self: true,
	}) as BrnFormControlLink<Value> | null;
	private readonly _generatedId = inject(BrnIds).next(this._options.idPrefix);
	private readonly _staticRequired = inject(new HostAttributeToken(REQUIRED_ATTRIBUTE), { optional: true }) !== null;
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly valueInput = input<Value | undefined, unknown>(undefined, {
		alias: 'value',
		transform: (raw) => (raw === undefined ? undefined : this._options.parse(raw)),
	});
	public readonly defaultValue = input<Value, unknown>(this._options.empty, {
		transform: (raw) => this._options.parse(raw),
	});
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly readonlyInput = input<boolean, unknown>(false, { alias: 'readonly', transform: booleanAttribute });
	public readonly requiredInput = input<boolean, unknown>(false, { alias: 'required', transform: booleanAttribute });
	public readonly id = input<string | null>(null);
	public readonly name = input<string | null>(null);
	public readonly form = input<string | null>(null);

	public readonly valueChange = output<Value>();
	public readonly valueChangeDetails = output<BrnFormControlChangeDetails<Value>>();
	public readonly touchedChange = output({ alias: 'touched' });

	protected readonly _program = brnProgram<
		BrnFormControlProgramState<Value>,
		BrnFormControlProgramEvent<Value>,
		BrnFormControlProgramCommand<Value>,
		BrnFormControlResult
	>({
		initial: brnInitialFormControlState(this._options.empty),
		update: (state, event) =>
			nextBrnFormControlState(state, event, { equal: this._options.equal, upstream: untracked(this._upstream) }),
		run: (command) => {
			brnRunFormControlCommand(command, {
				host: this._element,
				document: this._document,
				browser: this._browser,
				valueChange: this.valueChange,
				valueChangeDetails: this.valueChangeDetails,
				touched: this.touchedChange,
				controlId: () => this.controlId(),
				relay: (value, cause) => {
					this._link?.settled(value, cause);
				},
				relayValue: (value) => {
					this._link?.valueChanged(value);
				},
				relayDisabled: (disabled) => {
					this._link?.disabledChanged(disabled);
				},
				afterRender: (callback) => {
					afterNextRender(callback, { injector: this._injector });
				},
				send: (event) => {
					this._program.send(event);
				},
			});
		},
	});

	private readonly _upstream = computed<BrnFormControlUpstream<Value>>(() =>
		this._link === null ? BRN_FORM_CONTROL_NO_UPSTREAM : { held: this._link.held() },
	);

	public readonly state = this._program.state;
	public readonly value = computed(() =>
		brnFormControlShownValue(this.state(), this._options.empty, { upstream: this._upstream() }),
	);
	public readonly controlId = computed(() => this.id() ?? this._generatedId);
	public readonly labelableId = this.controlId;
	public readonly disabled = computed(() => brnFormControlDisabled(this.state()));
	public readonly readonly = computed(() => brnFormControlReadonly(this.state()));
	public readonly required = computed(() => this._staticRequired || this.requiredInput());
	public readonly touched = computed(() => brnFormControlTouched(this.state(), this._field.touched()));
	public readonly dirty = computed(() =>
		brnFormControlDirtyWith(
			this.state(),
			{ equal: this._options.equal, upstream: this._upstream() },
			this._field.dirty(),
		),
	);
	public readonly focused = computed(() => brnFormControlFocused(this.state()));
	public readonly focusVisible = computed(() => brnFormControlFocusVisible(this.state()));
	public readonly invalid = computed(() => this._field.spartanInvalid() ?? false);
	public readonly fieldState = this._field.controlState;
	public readonly labelId = computed(() => brnFormControlLabelId(this.state()));
	public readonly fieldDescribedBy = computed(() => this._a11y?.describedBy() ?? null);

	constructor() {
		afterNextRender(() => {
			this._program.send({ type: 'rendered' });
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnFormControl<Value>>): void {
		if (changes.valueInput !== undefined) {
			this._program.send({ type: 'value-input-changed', value: this.valueInput() });
		}
		if (changes.defaultValue !== undefined) {
			this._program.send({ type: 'default-value-input-changed', value: this.defaultValue() });
		}
		if (changes.disabledInput !== undefined) {
			this._program.send({ type: 'disabled-input-changed', disabled: this.disabledInput() });
		}
		if (changes.readonlyInput !== undefined) {
			this._program.send({ type: 'readonly-input-changed', readonly: this.readonlyInput() });
		}
		if (changes.id !== undefined) this._program.send({ type: 'id-input-changed' });
	}

	ngOnInit(): void {
		this._program.send({ type: 'initialised' });
	}

	public propose(value: Value, cause: Event | null): void {
		this._program.send({ type: 'change-proposed', value, cause });
	}

	public upstreamDisabledChanged(disabled: boolean): void {
		this._program.send({ type: 'upstream-disabled-changed', disabled });
	}

	public setValue(value: Value): void {
		this._program.send({ type: 'program-value-set', value });
	}

	public writeValue(raw: unknown): void {
		this._program.send({ type: 'form-value-written', value: this._options.parse(raw) });
	}

	public registerOnChange(listener: BrnFormControlChangeFn<Value>): void {
		this._program.send({ type: 'form-change-registered', listener });
	}

	public registerOnTouched(listener: BrnFormControlTouchFn): void {
		this._program.send({ type: 'form-touch-registered', listener });
	}

	public setDisabledState(disabled: boolean): void {
		this._program.send({ type: 'form-disabled-changed', disabled });
	}

	protected _focusedIn(event: FocusEvent): void {
		this._program.send({ type: 'focused', visible: brnFocusIsVisible(event) });
	}

	protected _focusedOut(event: FocusEvent): void {
		if (brnFocusStaysInside(this._element, event)) return;
		this._program.send({ type: 'blurred' });
	}
}
