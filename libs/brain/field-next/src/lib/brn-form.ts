import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	Injector,
	input,
	type OnChanges,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { brnFieldComesBefore, brnFieldFocusInvalid } from './brn-field-dom';
import {
	BRN_FIELD_CONFIG,
	BRN_FORM,
	type BrnFieldFormValues,
	type BrnFormFieldRef,
	type BrnFormRef,
} from './brn-field-token';
import type {
	BrnFieldShowErrors,
	BrnFieldSnapshot,
	BrnFieldTrigger,
	BrnFieldValidationMode,
} from './model/brn-field-model';
import {
	BRN_FORM_INITIAL,
	BRN_FORM_NO_ERRORS,
	type BrnFormCommand,
	type BrnFormErrors,
	brnFormErrorsFor,
	type BrnFormEvent,
	type BrnFormResult,
	type BrnFormState,
	nextBrnFormState,
} from './model/brn-form-model';

const SUBMIT = 'submit';

export interface BrnFormSubmitDetails {
	readonly values: BrnFieldFormValues;
	readonly event: Event;
	readonly reason: 'none';
}

function documentOrder(a: HTMLElement | null, b: HTMLElement | null): number {
	if (a === null || b === null) return (a === null ? 1 : 0) - (b === null ? 1 : 0);
	if (brnFieldComesBefore(a, b)) return -1;
	return brnFieldComesBefore(b, a) ? 1 : 0;
}

function blockedInOrder(fields: readonly BrnFormFieldRef[]): readonly BrnFormFieldRef[] {
	return fields
		.filter((field) => untracked(field.blocked))
		.map((field) => ({ field, target: field.focusTarget() }))
		.sort((a, b) => documentOrder(a.target, b.target))
		.map((entry) => entry.field);
}

function valuesOf(fields: readonly BrnFormFieldRef[]): BrnFieldFormValues {
	return Object.fromEntries(
		fields.flatMap((field) => {
			const name = untracked(field.name);
			return name === null || untracked(field.excluded) ? [] : [[name, field.formValue()]];
		}),
	);
}

@Directive({
	selector: 'form[brnForm]',
	exportAs: 'brnForm',
	providers: [{ provide: BRN_FORM, useExisting: forwardRef(() => BrnForm) }],
	host: {
		novalidate: '',
		'(reset)': '_reset()',
	},
})
export class BrnForm implements BrnFormRef, OnChanges {
	private readonly _config = inject(BRN_FIELD_CONFIG, { optional: true });
	private readonly _injector = inject(Injector);
	public readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
	private readonly _listening = new AbortController();
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._listening.abort();
		this._program.send({ type: 'destroyed' });
	});

	public readonly errorsInput = input<BrnFormErrors | null>(null, { alias: 'errors' });
	public readonly validationModeInput = input<BrnFieldValidationMode | null>(null, { alias: 'validationMode' });
	public readonly preventsDefault = input<boolean>(true);

	public readonly formSubmit = output<BrnFormSubmitDetails>();

	private readonly _program = brnProgram<
		BrnFormState<BrnFormFieldRef>,
		BrnFormEvent<Event, BrnFormFieldRef>,
		BrnFormCommand<Event, BrnFormFieldRef>,
		BrnFormResult
	>({
		initial: BRN_FORM_INITIAL,
		update: nextBrnFormState,
		run: (command) => {
			this._run(command);
		},
	});

	public readonly state = this._program.state;
	public readonly showErrors = input<BrnFieldShowErrors | null>(null);
	public readonly validationMode = computed(() => this.validationModeInput() ?? this._config?.validationMode ?? null);
	public readonly trigger = computed<BrnFieldTrigger | null>(() => {
		const shows = this.showErrors();
		if (shows !== null) return { kind: 'rule', shows };
		const mode = this.validationModeInput();
		return mode === null ? null : { kind: 'mode', mode };
	});
	public readonly errors = computed(() => {
		const state = this.state();
		return state.kind === 'destroyed' ? BRN_FORM_NO_ERRORS : state.errors;
	});

	constructor() {
		this.element.addEventListener(
			SUBMIT,
			(event) => {
				this._program.send({ type: 'submit-attempted', cause: event });
			},
			{ capture: true, signal: this._listening.signal },
		);
	}

	ngOnChanges(changes: SimpleChanges<BrnForm>): void {
		if (changes.preventsDefault !== undefined) {
			this._program.send({ type: 'prevents-default-input-changed', prevents: this.preventsDefault() });
		}
		if (changes.showErrors !== undefined || changes.validationModeInput !== undefined) {
			this._program.send({ type: 'trigger-changed', trigger: untracked(this.trigger) });
		}
		if (changes.errorsInput !== undefined) {
			this._program.send({ type: 'errors-input-changed', errors: this.errorsInput() ?? BRN_FORM_NO_ERRORS });
		}
	}

	public errorsFor(name: string | null): readonly string[] {
		return brnFormErrorsFor(this.state(), name);
	}

	public values(): BrnFieldFormValues {
		const state = untracked(this.state);
		return state.kind === 'destroyed' ? {} : valuesOf(state.fields.map((entry) => entry.field));
	}

	public snapshotOf(name: string): BrnFieldSnapshot | null {
		const state = this.state();
		if (state.kind === 'destroyed') return null;
		return state.fields.find((entry) => entry.name === name)?.field.snapshot() ?? null;
	}

	public clearError(name: string): void {
		this._program.send({ type: 'error-cleared', name });
	}

	public fieldRegistered(source: string, name: string | null, field: BrnFormFieldRef): void {
		this._program.send({ type: 'field-registered', source, name, field });
	}

	public fieldRenamed(source: string, name: string | null): void {
		this._program.send({ type: 'field-renamed', source, name });
	}

	public fieldUnregistered(source: string): void {
		this._program.send({ type: 'field-unregistered', source });
	}

	public validate(name: string | null = null): void {
		this._program.send({ type: 'validation-requested', name });
	}

	protected _reset(): void {
		this._program.send({ type: 'reset-observed' });
	}

	private _run(command: BrnFormCommand<Event, BrnFormFieldRef>): void {
		switch (command.type) {
			case 'validate-fields': {
				for (const field of command.fields) field.requestValidation(command.submit);
				return;
			}
			case 'settle-submit': {
				this._program.send({
					type: 'fields-settled',
					cause: command.cause,
					blocked: blockedInOrder(command.fields),
				});
				return;
			}
			case 'prevent-submit': {
				command.cause.preventDefault();
				command.cause.stopImmediatePropagation();
				return;
			}
			case 'emit-submit': {
				if (command.preventDefault) command.cause.preventDefault();
				this.formSubmit.emit({ values: valuesOf(command.fields), event: command.cause, reason: 'none' });
				return;
			}
			case 'await-render': {
				afterNextRender(
					() => {
						this._program.send({ type: 'render-passed' });
					},
					{ injector: this._injector },
				);
				return;
			}
			case 'reset-fields': {
				for (const field of command.fields) field.resetObserved();
				return;
			}
			case 'read-invalid': {
				this._program.send({ type: 'invalid-read', blocked: blockedInOrder(command.fields) });
				return;
			}
			case 'notify-errors': {
				command.field.formErrorsChanged(command.errors);
				return;
			}
			case 'notify-trigger': {
				for (const field of command.fields) field.formTriggerChanged(command.trigger);
				return;
			}
			case 'focus-field': {
				const target = command.field.focusTarget();
				if (target !== null) brnFieldFocusInvalid(target);
				return;
			}
		}
	}
}
