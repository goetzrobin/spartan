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
import { brnFocusStaysInside, BrnIds, brnOptional, brnOwnEvent, brnProgram } from '@spartan-ng/brain/core';
import { BRN_FORM, BrnFieldBinding, type BrnFieldWatcher } from '@spartan-ng/brain/field-next';
import { brnFocusIsVisible } from './brn-form-control-dom';
import { BRN_REQUIRED_ATTRIBUTE, brnFormControlFieldState } from './brn-form-control-field';
import { brnFormControlHandle } from './brn-form-control-handle';
import { brnRunFormControlCommand } from './brn-form-control-runner';
import { brnFormControlContext, brnFormControlSignals } from './brn-form-control-signals';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_MEMBERS,
	BRN_FORM_CONTROL_OPTIONS,
	type BrnFormControlChangeDetails,
	type BrnFormControlChangeFn,
	type BrnFormControlGovernor,
	brnFormControlInputValue,
	type BrnFormControlOptions,
	type BrnFormControlProgramCommand,
	type BrnFormControlProgramEvent,
	type BrnFormControlProgramState,
	type BrnFormControlRef,
	type BrnFormControlTouchFn,
} from './brn-form-control-token';
import { brnFormControlLabelRole } from './model/brn-form-control-label';
import {
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlGovernance,
	type BrnFormControlResult,
	type BrnFormControlSettle,
	brnInitialFormControlState,
} from './model/brn-form-control-model';
import { nextBrnFormControlState } from './model/brn-form-control-steps';
import { brnFormControlOwnDisabled } from './model/brn-form-control-views';

const SELF = { self: true, optional: true } as const;

@Directive({
	selector: '[brnFormControl]',
	exportAs: 'brnFormControl',
	providers: [
		{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BrnFormControl), multi: true },
		{ provide: BRN_FORM_CONTROL, useExisting: forwardRef(() => BrnFormControl) },
	],
	hostDirectives: [BrnFieldBinding],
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
	private readonly _binding = inject(BrnFieldBinding, { self: true });
	private readonly _source = this._binding.source;
	private readonly _labelable = this._binding.labelable;
	private readonly _generatedId = inject(BrnIds).next(this._options.idPrefix);
	private readonly _staticRequired = inject(BRN_REQUIRED_ATTRIBUTE, { optional: true }) !== null;
	private readonly _form = inject(BRN_FORM, { optional: true });

	public readonly valueInput = input<Value | undefined, unknown>(undefined, {
		alias: 'value',
		transform: (raw) => brnFormControlInputValue(this._options, raw),
	});
	public readonly defaultValue = input<Value, unknown>(this._options.empty, {
		transform: (raw) => this._options.parse(raw),
	});
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly readonlyInput = input<boolean, unknown>(false, { alias: 'readonly', transform: booleanAttribute });
	public readonly requiredInput = input<boolean, unknown>(false, { alias: 'required', transform: booleanAttribute });
	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly nameInput = input<string | null>(null, { alias: 'name' });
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
			nextBrnFormControlState(
				state,
				event,
				untracked(() => brnFormControlContext(this._options, this._governance())),
			),
		run: (command) => {
			brnRunFormControlCommand(command, {
				host: this._element,
				document: this._document,
				browser: this._browser,
				valueChange: this.valueChange,
				valueChangeDetails: this.valueChangeDetails,
				touched: this.touchedChange,
				controlId: () => this.controlId(),
				fieldLabelId: () => untracked(this._binding.labelId),
				governor: () => untracked(() => this._governor()),
				fieldValueReported: (value) => {
					const filled = this.filled(value);
					this._binding.send({ type: 'control-value-changed', source: this._source, value, filled });
				},
				fieldDisabledReported: (disabled) => {
					this._binding.send({ type: 'control-disabled-changed', source: this._source, disabled });
				},
				fieldUnfocused: () => {
					const role = untracked(this._governance).kind;
					this._binding.send({ type: 'control-focus-released', source: this._source, role });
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

	private readonly _governor = computed(
		() => this._injector.get(BRN_FORM_CONTROL_GOVERNOR, null, SELF) as BrnFormControlGovernor<Value> | null,
	);
	private readonly _members = computed(() => this._injector.get(BRN_FORM_CONTROL_MEMBERS, null, SELF));
	private readonly _handle = brnFormControlHandle({
		host: this._element,
		form: () => this._form?.element ?? null,
		members: () => untracked(this._members),
		value: () => untracked(this.value),
		filled: () => this.filled(),
	});
	private readonly _governance = computed<BrnFormControlGovernance<Value>>(
		() => this._governor()?.governance() ?? BRN_FORM_CONTROL_OWN,
	);
	private readonly _fieldWatcher: BrnFieldWatcher = {
		disabledChanged: (disabled) => {
			this._program.send({ type: 'field-disabled-changed', disabled });
		},
	};
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._binding.unwatch(this._fieldWatcher);
		this._program.send({ type: 'destroyed' });
		this._binding.send({ type: 'control-unregistered', source: this._source });
		this._labelable?.send({ type: 'control-id-unregistered', source: this._generatedId });
	});

	public readonly state = this._program.state;
	private readonly _views = brnFormControlSignals(this._program.state, this._options, this._governance, this._binding);
	public readonly value = this._views.value;
	public readonly controlId = computed(() => this.id() ?? this._generatedId);
	public readonly labelableId = this.controlId;
	public readonly name = computed(() => this._views.fieldName() ?? this.nameInput());
	public readonly disabled = this._views.disabled;
	public readonly readonly = this._views.readonly;
	public readonly required = computed(() => this._staticRequired || this.requiredInput());
	public readonly touched = this._views.touched;
	public readonly dirty = this._views.dirty;
	public readonly focused = this._views.focused;
	public readonly focusVisible = this._views.focusVisible;
	public readonly valueGiven = this._views.valueGiven;
	public readonly invalid = computed(() => this._binding.control().invalid);
	public readonly valid = computed(() => this._binding.control().facts.valid);
	public readonly fieldState = computed(() => brnFormControlFieldState(this._binding.forms(), this.invalid()));
	public readonly labelId = this._views.labelId;
	public readonly fieldDescribedBy = computed(() => this._binding.describedBy(null));
	protected readonly _rendered = afterNextRender(() => {
		this._program.send({ type: 'rendered' });
	});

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
		if (changes.id !== undefined) {
			this._program.send({ type: 'id-input-changed' });
			if (!changes.id.firstChange) this._registerId();
		}
		if (changes.nameInput !== undefined && !changes.nameInput.firstChange) {
			this._binding.send({ type: 'control-renamed', source: this._source, name: this.nameInput() });
		}
	}

	ngOnInit(): void {
		this._binding.watch(this._fieldWatcher);
		this._program.send({ type: 'initialised' });
		this._registerId();
		this._register();
	}

	private _registerId(): void {
		const [source, id] = [this._generatedId, this.controlId()];
		const role = brnFormControlLabelRole(this._options.labelTarget ?? true, untracked(this._governance));
		if (role === 'own') this._labelable?.send({ type: 'control-id-registered', source, id });
		else this._labelable?.send({ type: 'grouped-control-id-registered', source, id, role });
	}

	public filled(value: Value = untracked(this.value)): boolean {
		return this._options.filled?.(value) ?? !this._options.equal(value, this._options.empty);
	}

	private _register(): void {
		const value = untracked(this.value);
		this._binding.send({
			type: 'control-registered',
			source: this._source,
			formsBy: untracked(this._binding.formsOwner),
			role: untracked(this._governance).kind,
			name: this.nameInput(),
			value,
			filled: this.filled(value),
			disabled: brnFormControlOwnDisabled(untracked(this.state)),
			invalid: false,
			handle: this._handle,
		});
	}

	public propose(value: Value, cause: Event | null, settle: BrnFormControlSettle | null = null): void {
		this._program.send({ type: 'change-proposed', value, cause: cause ?? brnOwnEvent(), settle });
	}

	public governorDisabledChanged(disabled: boolean): void {
		this._program.send({ type: 'governor-disabled-changed', disabled });
	}

	public forceInvalidChanged(invalid: boolean): void {
		this._binding.send({ type: 'control-invalid-changed', source: this._source, invalid });
	}

	public focusLost(): void {
		this._program.send({ type: 'focus-lost' });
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
		this._binding.send({ type: 'control-focused', source: this._source, role: untracked(this._governance).kind });
	}

	protected _focusedOut(event: FocusEvent): void {
		if (brnFocusStaysInside(this._element, event)) return;
		this._program.send({ type: 'blurred' });
		const [role, value] = [untracked(this._governance).kind, untracked(this.value)];
		this._binding.send({ type: 'control-blurred', source: this._source, role, value });
	}
}
