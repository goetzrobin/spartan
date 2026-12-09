import {
	type AfterViewInit,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	output,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { BrnFieldBinding } from './brn-field-binding';
import type { BrnFieldControlHandle, BrnFieldValidatable } from './brn-field-token';
import { brnFieldMarks } from './model/brn-field-views';

const ID_PREFIX = 'brn-field-control';
const INPUT_TAG = 'INPUT';
const EMPTY = '';

export interface BrnFieldControlChangeDetails {
	readonly value: string;
	readonly event: Event;
	readonly reason: 'none';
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
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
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
export class BrnFieldControl implements BrnFieldControlHandle, AfterViewInit, OnChanges {
	private readonly _element = inject<ElementRef<BrnFieldValidatable>>(ElementRef).nativeElement;
	private readonly _binding = inject(BrnFieldBinding, { self: true });
	private readonly _labelable = this._binding.labelable;
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _source = this._generatedId;
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._binding.send({ type: 'control-unregistered', source: this._source });
		this._labelable?.send({ type: 'control-id-unregistered', source: this._source });
	});

	public readonly id = input<string | null>(null);
	public readonly nameInput = input<string | null>(null, { alias: 'name' });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
	public readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly valueChange = output<string>();
	public readonly valueChangeDetails = output<BrnFieldControlChangeDetails>();

	public readonly field = this._binding.field;
	public readonly controlId = computed(() => this.id() ?? this._generatedId);
	public readonly name = computed(() => this._fieldName() ?? this.nameInput());
	public readonly disabled = computed(
		() => this._binding.disabled() || this.disabledInput() || this._binding.forms()?.status === 'disabled',
	);
	public readonly facts = computed(() => ({ ...this.field.facts(), disabled: this.disabled() }));
	public readonly marks = computed(() => brnFieldMarks(this.facts()));
	public readonly invalid = computed(
		() => this.forceInvalid() || (this.field.facts().valid === false && !this.disabled()),
	);
	public readonly labelledBy = computed(() => this.ariaLabelledby() ?? this._binding.labelId());
	public readonly describedBy = computed(() => this._binding.describedBy(this.ariaDescribedby()));

	private readonly _fieldName = computed(() => (this._binding.inField ? this.field.name() : null));

	ngOnChanges(changes: SimpleChanges<BrnFieldControl>): void {
		if (changes.id !== undefined && !changes.id.firstChange) this._registerId();
		if (changes.nameInput !== undefined && !changes.nameInput.firstChange) this._register();
	}

	ngAfterViewInit(): void {
		this._registerId();
		this._register();
	}

	public focusTarget(): HTMLElement {
		return this._element;
	}

	public validatable(): BrnFieldValidatable {
		return this._element;
	}

	public value(): string {
		return this._element.value;
	}

	private _registerId(): void {
		this._labelable?.send({ type: 'control-id-registered', source: this._source, id: this.controlId() });
	}

	private _register(): void {
		this._binding.send({
			type: 'control-registered',
			source: this._source,
			name: this.nameInput(),
			value: this._element.value,
			filled: this._element.value !== EMPTY,
			handle: this,
		});
	}

	protected _changed(event: Event): void {
		const value = this._element.value;
		const canceled = new AbortController();
		this.valueChange.emit(value);
		this.valueChangeDetails.emit({
			value,
			event,
			reason: 'none',
			cancel: () => {
				canceled.abort();
			},
		});
		if (canceled.signal.aborted || event.defaultPrevented) return;
		this._binding.send({ type: 'control-value-changed', value, filled: value !== EMPTY });
	}

	protected _focused(): void {
		this._binding.send({ type: 'control-focused' });
	}

	protected _blurred(): void {
		this._binding.send({ type: 'control-blurred', value: this._element.value });
	}

	protected _entered(event: Event): void {
		if (this._element.tagName !== INPUT_TAG || event.defaultPrevented) return;
		this._binding.send({ type: 'control-committed', value: this._element.value });
	}
}
