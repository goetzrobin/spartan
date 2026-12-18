import {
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
import { brnBooleanOrTrue, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_FORM, type BrnFieldFormValues, type BrnFormRef } from './brn-field-token';
import {
	BRN_FORM_CELL,
	BRN_FORM_REGISTRY,
	type BrnFormCell,
	brnFormCell,
	type BrnFormSubmitDetails,
} from './brn-form-cell';
import type {
	BrnFieldShowErrors,
	BrnFieldSnapshot,
	BrnFieldTrigger,
	BrnFieldValidationMode,
} from './model/brn-field-model';
import { BRN_FORM_NO_ERRORS, type BrnFormErrors, brnFormErrorsFor } from './model/brn-form-model';

export type { BrnFormSubmitDetails } from './brn-form-cell';

const SUBMIT = 'submit';

function brnFormRoot(): BrnFormCell {
	const injector = inject(Injector);
	return brnFormCell((details) => {
		injector.get(BrnForm).formSubmit.emit(details);
	});
}

@Directive({
	selector: 'form[brnForm]',
	exportAs: 'brnForm',
	providers: [
		{ provide: BRN_FORM_CELL, useFactory: brnFormRoot },
		{ provide: BRN_FORM_REGISTRY, useFactory: () => inject(BRN_FORM_CELL, { self: true }).registry },
		{ provide: BRN_FORM, useExisting: forwardRef(() => BrnForm) },
	],
	host: {
		novalidate: '',
		'(reset)': '_reset()',
	},
})
export class BrnForm implements BrnFormRef, OnChanges {
	public readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
	private readonly _listening = new AbortController();
	private readonly _cell = inject(BRN_FORM_CELL, { self: true });
	private readonly _program = this._cell.program;
	private readonly _state = this._program.state;
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._listening.abort();
	});

	public readonly errorsInput = input<BrnFormErrors | undefined, BrnUnset<BrnFormErrors>>(undefined, {
		alias: 'errors',
		transform: brnOptional,
	});
	public readonly validationModeInput = input<BrnFieldValidationMode | undefined, BrnUnset<BrnFieldValidationMode>>(
		undefined,
		{ alias: 'validationMode', transform: brnOptional },
	);
	public readonly preventsDefault = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });

	public readonly formSubmit = output<BrnFormSubmitDetails>();

	public readonly showErrors = input<BrnFieldShowErrors | undefined, BrnUnset<BrnFieldShowErrors>>(undefined, {
		transform: brnOptional,
	});
	public readonly trigger = computed<BrnFieldTrigger | null>(() => {
		const shows = this.showErrors();
		if (shows !== undefined) return { kind: 'rule', shows };
		const mode = this.validationModeInput();
		return mode === undefined ? null : { kind: 'mode', mode };
	});
	public readonly validationMode = computed<BrnFieldValidationMode | null>(() => {
		const trigger = this.trigger();
		return trigger?.kind === 'mode' ? trigger.mode : null;
	});
	public readonly errors = computed(() => {
		const state = this._state();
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
		return brnFormErrorsFor(this._state(), name);
	}

	public values(): BrnFieldFormValues {
		return this._cell.values();
	}

	public snapshotOf(name: string): BrnFieldSnapshot | null {
		const state = this._state();
		if (state.kind === 'destroyed') return null;
		return state.fields.find((entry) => entry.name === name)?.field.snapshot() ?? null;
	}

	public clearError(name: string): void {
		this._program.send({ type: 'error-cleared', name });
	}

	public validate(name: string | null = null): void {
		this._program.send({ type: 'validation-requested', name });
	}

	protected _reset(): void {
		this._program.send({ type: 'reset-observed' });
	}
}
