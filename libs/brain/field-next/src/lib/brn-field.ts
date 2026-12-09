import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	numberAttribute,
	untracked,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnMs } from '@spartan-ng/brain/core';
import { brnFieldCell } from './brn-field-cell';
import {
	BRN_FIELD,
	BRN_FORM,
	BRN_LABELABLE,
	type BrnFieldProgramOutsideEvent,
	type BrnFieldRef,
	type BrnFieldValidateFn,
	type BrnFieldWatcher,
	type BrnFormFieldRef,
	type BrnLabelableRef,
} from './brn-field-token';
import { brnLabelableCell } from './brn-labelable-cell';
import { brnFieldExcluded } from './model/brn-field-control-views';
import type { BrnFieldShowErrors, BrnFieldTrigger, BrnFieldValidationMode } from './model/brn-field-model';
import { brnFieldControlOf, brnFieldSubmitBlocked, brnFieldValidityData } from './model/brn-field-reads';
import { BRN_FIELD_SCOPE } from './model/brn-field-scope';

const ID_PREFIX = 'brn-field';

function optionalBoolean(value: unknown): boolean | null {
	return value === null || value === undefined ? null : booleanAttribute(value);
}

@Directive({
	selector: '[brnField],brn-field',
	exportAs: 'brnField',
	providers: [
		{ provide: BRN_FIELD, useExisting: forwardRef(() => BrnField) },
		{ provide: BRN_LABELABLE, useFactory: () => inject(BrnField).labelable },
	],
	host: {
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-matches-spartan-invalid]': 'marks().invalid === "" ? "true" : null',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
	},
})
export class BrnField implements BrnFieldRef, BrnFormFieldRef, OnChanges, OnInit {
	private readonly _form = inject(BRN_FORM, { optional: true });
	private readonly _source = inject(BrnIds).next(ID_PREFIX);

	public readonly nameInput = input<string | null>(null, { alias: 'name' });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly invalidInput = input<boolean, unknown>(false, { alias: 'invalid', transform: booleanAttribute });
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly dataInvalid = input<boolean, unknown>(false, { alias: 'data-invalid', transform: booleanAttribute });
	public readonly touchedInput = input<boolean | null, unknown>(null, { alias: 'touched', transform: optionalBoolean });
	public readonly dirtyInput = input<boolean | null, unknown>(null, { alias: 'dirty', transform: optionalBoolean });
	public readonly validate = input<BrnFieldValidateFn | null>(null);
	public readonly validationMode = input<BrnFieldValidationMode | null>(null);
	public readonly validationDebounceTime = input<number | null, unknown>(null, {
		transform: (value) => (value === null || value === undefined ? null : numberAttribute(value)),
	});

	public readonly showErrors = input<BrnFieldShowErrors | null>(null);

	private readonly _cell = brnFieldCell({
		native: 'validated',
		mode: 'onSubmit',
		validate: () => untracked(this.validate),
		renamed: (name) => {
			this._form?.fieldRenamed(this._source, name);
		},
	});
	private readonly _field = this._cell.ref;
	public readonly labelable: BrnLabelableRef = brnLabelableCell(
		'field',
		() => this,
		() => BRN_FIELD_SCOPE,
	);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._form?.fieldUnregistered(this._source));

	public readonly state = this._cell.ref.state;
	public readonly context = this._cell.ref.context;
	public readonly facts = this._cell.ref.facts;
	public readonly marks = this._cell.ref.marks;
	public readonly validity = this._cell.ref.validity;
	public readonly name = this._cell.ref.name;
	public readonly disabled = this._cell.ref.disabled;
	public readonly formErrors = this._cell.ref.formErrors;
	public readonly snapshot = this._cell.ref.snapshot;
	public readonly controlId = this.labelable.controlId;
	public readonly labelId = this.labelable.labelId;
	public readonly messageIds = this.labelable.messageIds;
	public readonly validityData = computed(() => brnFieldValidityData(this.state(), this.context()));
	public readonly blocked = computed(() => brnFieldSubmitBlocked(this.state(), this.context()));
	public readonly excluded = computed(() => brnFieldExcluded(this.state(), this.context()));

	ngOnChanges(changes: SimpleChanges<BrnField>): void {
		const program = this._cell.program;
		if (changes.nameInput !== undefined) program.send({ type: 'name-input-changed', name: this.nameInput() });
		if (changes.disabledInput !== undefined) {
			program.send({ type: 'disabled-input-changed', disabled: this.disabledInput() });
		}
		if (changes.invalidInput !== undefined || changes.forceInvalid !== undefined || changes.dataInvalid !== undefined) {
			program.send({
				type: 'invalid-input-changed',
				invalid: this.invalidInput() || this.forceInvalid() || this.dataInvalid(),
			});
		}
		if (changes.touchedInput !== undefined) {
			program.send({ type: 'touched-input-changed', touched: this.touchedInput() });
		}
		if (changes.dirtyInput !== undefined) program.send({ type: 'dirty-input-changed', dirty: this.dirtyInput() });
		if (changes.validationMode !== undefined) {
			program.send({ type: 'validation-mode-input-changed', mode: this.validationMode() });
		}
		if (changes.showErrors !== undefined) {
			program.send({ type: 'show-errors-input-changed', shows: this.showErrors() });
		}
		if (changes.validationDebounceTime === undefined) return;
		const debounce = this.validationDebounceTime();
		program.send({ type: 'debounce-input-changed', debounce: debounce === null ? null : brnMs(debounce) });
	}

	ngOnInit(): void {
		this._form?.fieldRegistered(this._source, untracked(this.name), this);
	}

	public send(event: BrnFieldProgramOutsideEvent): void {
		this._field.send(event);
	}

	public watchDisabled(watcher: BrnFieldWatcher): void {
		this._field.watchDisabled(watcher);
	}

	public unwatchDisabled(watcher: BrnFieldWatcher): void {
		this._field.unwatchDisabled(watcher);
	}

	public watchDisplay(watcher: BrnFieldWatcher): void {
		this._field.watchDisplay(watcher);
	}

	public unwatchDisplay(watcher: BrnFieldWatcher): void {
		this._field.unwatchDisplay(watcher);
	}

	public formErrorsChanged(errors: readonly string[]): void {
		this._cell.formErrorsChanged(errors);
	}

	public formTriggerChanged(trigger: BrnFieldTrigger | null): void {
		this._cell.formTriggerChanged(trigger);
	}

	public value(): unknown {
		const control = brnFieldControlOf(untracked(this.state));
		switch (control.kind) {
			case 'none': {
				return untracked(this.validityData).value;
			}
			case 'registered': {
				return control.handle.value();
			}
		}
	}

	public formValue(): unknown {
		const control = brnFieldControlOf(untracked(this.state));
		switch (control.kind) {
			case 'none': {
				return untracked(this.validityData).value;
			}
			case 'registered': {
				return control.handle.formValue();
			}
		}
	}

	public focusTarget(): HTMLElement | null {
		const control = brnFieldControlOf(untracked(this.state));
		switch (control.kind) {
			case 'none': {
				return null;
			}
			case 'registered': {
				return control.handle.focusTarget();
			}
		}
	}

	public requestValidation(submit: boolean): void {
		const value = this.value();
		if (submit) this._field.send({ type: 'form-submitted', value });
		else this._field.send({ type: 'validation-requested', value });
	}

	public resetObserved(): void {
		const control = brnFieldControlOf(untracked(this.state));
		const filled = control.kind === 'registered' && control.handle.filled();
		this._field.send({ type: 'form-reset', value: this.value(), filled });
	}

	public validateNow(): void {
		this.requestValidation(false);
	}
}
