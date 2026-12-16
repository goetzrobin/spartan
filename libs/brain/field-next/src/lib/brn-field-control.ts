import {
	type AfterViewInit,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	type DoCheck,
	ElementRef,
	inject,
	input,
	type OnChanges,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnOptional, brnOptionalBoolean, brnProgram, type BrnUnset } from '@spartan-ng/brain/core';
import { BrnFieldBinding } from './brn-field-binding';
import { BRN_FIELD_PORT } from './brn-field-reports';
import {
	BRN_FORM,
	type BrnFieldControlHandle,
	type BrnFieldValidatable,
	type BrnFieldValidatableEntry,
	type BrnFieldWatcher,
} from './brn-field-token';
import {
	BRN_FIELD_CHANGE_INITIAL,
	type BrnFieldChangeCommand,
	type BrnFieldChangeEvent,
	type BrnFieldChangeResult,
	type BrnFieldChangeState,
	nextBrnFieldChangeState,
} from './model/brn-field-change-model';
import { brnFieldMarks } from './model/brn-field-views';

const ROLE = 'own';

const ID_PREFIX = 'brn-field-control';
const INPUT_TAG = 'INPUT';
const EMPTY = '';
const ENTRY_KEY = '';

export type BrnFieldControlChangeReason = 'none';

export interface BrnFieldControlChangeDetails {
	readonly value: string;
	readonly reason: BrnFieldControlChangeReason;
	readonly event: Event;
	cancel(): void;
}

@Directive({
	selector: 'input[brnFieldControl],textarea[brnFieldControl],select[brnFieldControl]',
	exportAs: 'brnFieldControl',
	hostDirectives: [BrnFieldBinding],
	host: {
		'[id]': 'controlId()',
		'[attr.name]': 'name()',
		'[disabled]': 'disabled()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.aria-invalid]': 'ariaInvalid() ? "true" : null',
		'[attr.data-matches-spartan-invalid]': 'invalid() ? "true" : null',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'(input)': '_changed($event)',
		'(focus)': '_focused()',
		'(blur)': '_blurred()',
		'(keydown.enter)': '_entered($event)',
	},
})
export class BrnFieldControl implements BrnFieldControlHandle, AfterViewInit, DoCheck, OnChanges {
	private readonly _element = inject<ElementRef<BrnFieldValidatable>>(ElementRef).nativeElement;
	private readonly _binding = inject(BrnFieldBinding, { self: true });
	private readonly _reports = inject(BRN_FIELD_PORT, { self: true }).reports;
	private readonly _labelable = this._binding.labelable;
	private readonly _form = inject(BRN_FORM, { optional: true });
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _source = this._binding.source;
	private readonly _changes = brnProgram<
		BrnFieldChangeState<string>,
		BrnFieldChangeEvent<string, Event>,
		BrnFieldChangeCommand<string, Event>,
		BrnFieldChangeResult
	>({
		initial: BRN_FIELD_CHANGE_INITIAL,
		update: nextBrnFieldChangeState,
		run: (command) => {
			this._run(command);
		},
	});
	private readonly _scopeWatcher: BrnFieldWatcher = {
		disabledChanged: (disabled) => {
			if (disabled) this._binding.send({ type: 'control-focus-released', source: this._source, role: ROLE });
		},
	};
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._binding.unwatch(this._scopeWatcher);
		this._changes.send({ type: 'destroyed' });
		this._binding.send({ type: 'control-unregistered', source: this._source });
		this._labelable?.send({ type: 'control-id-unregistered', source: this._source });
	});

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly nameInput = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'name',
		transform: brnOptional,
	});
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaInvalidInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	public readonly valueChange = output<string>();
	public readonly valueChangeDetails = output<BrnFieldControlChangeDetails>();

	public readonly field = this._binding.field;
	public readonly controlId = computed(() => this.id() ?? this._generatedId);
	public readonly name = computed(() => this._binding.controlName() ?? this.nameInput() ?? null);
	public readonly facts = computed(() => this._binding.control().facts);
	public readonly disabled = computed(() => this.facts().disabled);
	public readonly marks = computed(() => brnFieldMarks(this.facts()));
	public readonly invalid = computed(() => this._binding.control().invalid);
	public readonly ariaInvalid = computed(() => this.ariaInvalidInput() ?? this.invalid());
	public readonly labelledBy = computed(() => this.ariaLabelledby() ?? this._binding.labelId());
	public readonly describedBy = computed(() => this._binding.describedBy(this.ariaDescribedby() ?? null));

	ngOnChanges(changes: SimpleChanges<BrnFieldControl>): void {
		if (changes.id !== undefined && !changes.id.firstChange) this._registerId();
		if (changes.disabledInput !== undefined) {
			this._binding.send({ type: 'control-disabled-changed', source: this._source, disabled: this.disabledInput() });
		}
		if (changes.forceInvalid !== undefined) {
			this._binding.send({ type: 'control-invalid-changed', source: this._source, invalid: this.forceInvalid() });
		}
		if (changes.nameInput !== undefined && !changes.nameInput.firstChange) {
			this._binding.send({ type: 'control-renamed', source: this._source, name: this.nameInput() ?? null });
		}
	}

	ngDoCheck(): void {
		this._reports.controlValueObserved(this._source, this.value(), this.filled());
	}

	ngAfterViewInit(): void {
		this._registerId();
		this._register();
		this._binding.watch(this._scopeWatcher);
	}

	public focusTarget(): HTMLElement {
		return this._element;
	}

	public validatable(): BrnFieldValidatableEntry {
		return { key: ENTRY_KEY, input: this._element };
	}

	public validatables(): readonly BrnFieldValidatableEntry[] {
		return [this.validatable()];
	}

	public value(): string {
		return this._element.value;
	}

	public formValue(): string {
		return this.value();
	}

	public filled(): boolean {
		return isFilled(this.value());
	}

	private _registerId(): void {
		this._labelable?.send({ type: 'control-id-registered', source: this._source, id: this.controlId() });
	}

	private _register(): void {
		this._binding.send({
			type: 'control-registered',
			source: this._source,
			formsBy: untracked(this._binding.formsOwner),
			role: ROLE,
			name: this.nameInput() ?? null,
			value: this.value(),
			filled: this.filled(),
			disabled: this.disabledInput(),
			invalid: this.forceInvalid(),
			handle: this,
		});
	}

	protected _changed(event: Event): void {
		this._changes.send({ type: 'input-observed', value: this.value(), cause: event });
	}

	private _run(command: BrnFieldChangeCommand<string, Event>): void {
		switch (command.type) {
			case 'announce-change': {
				const { id, value, cause } = command;
				try {
					this.valueChange.emit(value);
					this.valueChangeDetails.emit({
						value,
						event: cause,
						reason: 'none',
						cancel: () => {
							this._changes.send({ type: 'change-canceled', id });
						},
					});
				} finally {
					this._changes.send({ type: 'change-announced', id, prevented: cause.defaultPrevented });
				}
				return;
			}
			case 'report-change': {
				this._binding.send({
					type: 'control-value-changed',
					source: this._source,
					value: command.value,
					filled: isFilled(command.value),
				});
				return;
			}
			case 'report-dismissed': {
				this._reports.controlValueDismissed(this._source, command.value);
				return;
			}
		}
	}

	protected _focused(): void {
		this._binding.send({ type: 'control-focused', source: this._source, role: ROLE });
	}

	protected _blurred(): void {
		this._binding.send({ type: 'control-blurred', source: this._source, role: ROLE, value: this.value() });
	}

	protected _entered(event: Event): void {
		if (this._element.tagName !== INPUT_TAG || event.defaultPrevented) return;
		const deferred = this._form !== null && this._element.form === this._form.element;
		this._reports.controlCommitted(this._source, this.value(), deferred);
	}
}

function isFilled(value: string): boolean {
	return value !== EMPTY;
}
