import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	InjectionToken,
	Injector,
	input,
	numberAttribute,
	untracked,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { BrnIds, brnMs, brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { brnFieldCell, type BrnFieldCell } from './brn-field-cell';
import { brnFormFieldPort } from './brn-field-form-port';
import { BRN_FIELD_FORMS_ABOVE, BRN_FIELD_REPORTS } from './brn-field-reports';
import {
	BRN_FIELD,
	BRN_LABELABLE,
	type BrnFieldControlHandle,
	type BrnFieldDisplayWatcher,
	type BrnFieldRef,
	type BrnFieldValidateFn,
	type BrnFieldWatcher,
	type BrnLabelableRef,
} from './brn-field-token';
import { BRN_FORM_REGISTRY } from './brn-form-cell';
import { brnLabelableCell } from './brn-labelable-cell';
import { brnFieldExcluded } from './model/brn-field-control-views';
import type { BrnFieldReportEvent, BrnFieldShowErrors, BrnFieldValidationMode } from './model/brn-field-model';
import {
	brnFieldControlOf,
	brnFieldHandleOf,
	brnFieldSubmitBlocked,
	brnFieldValidityData,
} from './model/brn-field-reads';

const ID_PREFIX = 'brn-field';

interface BrnFieldRoot {
	readonly source: string;
	readonly cell: BrnFieldCell;
}

const BRN_FIELD_ROOT = new InjectionToken<BrnFieldRoot>('BrnFieldRoot');

function brnFieldRoot(): BrnFieldRoot {
	const injector = inject(Injector);
	const form = inject(BRN_FORM_REGISTRY, { optional: true });
	const source = inject(BrnIds).next(ID_PREFIX);
	const cell = brnFieldCell({
		native: 'validated',
		mode: 'onSubmit',
		validate: () => untracked(injector.get(BrnField).validate) ?? null,
		renamed: (name) => {
			form?.fieldRenamed(source, name);
		},
	});
	return { source, cell };
}

function brnFieldFormsAbove(): () => unknown {
	const injector = inject(Injector);
	return () => injector.get(NgControl, null, { optional: true });
}

@Directive({
	selector: '[brnField],brn-field',
	exportAs: 'brnField',
	providers: [
		{ provide: BRN_FIELD_ROOT, useFactory: brnFieldRoot },
		{ provide: BRN_FIELD_REPORTS, useFactory: () => inject(BRN_FIELD_ROOT, { self: true }).cell.reports },
		{ provide: BRN_FIELD_FORMS_ABOVE, useFactory: brnFieldFormsAbove },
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
export class BrnField implements BrnFieldRef, OnChanges, OnInit {
	private readonly _form = inject(BRN_FORM_REGISTRY, { optional: true });
	private readonly _root = inject(BRN_FIELD_ROOT, { self: true });
	private readonly _source = this._root.source;

	public readonly nameInput = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'name',
		transform: brnOptional,
	});
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly invalidInput = input<boolean, unknown>(false, { alias: 'invalid', transform: booleanAttribute });
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly dataInvalid = input<boolean, unknown>(false, { alias: 'data-invalid', transform: booleanAttribute });
	public readonly touchedInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'touched',
		transform: brnOptionalBoolean,
	});
	public readonly dirtyInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'dirty',
		transform: brnOptionalBoolean,
	});
	public readonly validate = input<BrnFieldValidateFn | undefined, BrnUnset<BrnFieldValidateFn>>(undefined, {
		transform: brnOptional,
	});
	public readonly validationMode = input<BrnFieldValidationMode | undefined, BrnUnset<BrnFieldValidationMode>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly validationDebounceTime = input<number | undefined, unknown>(undefined, {
		transform: (value) => (value === null || value === undefined ? undefined : Math.max(0, numberAttribute(value, 0))),
	});

	public readonly showErrors = input<BrnFieldShowErrors | undefined, BrnUnset<BrnFieldShowErrors>>(undefined, {
		transform: brnOptional,
	});

	private readonly _cell = this._root.cell;
	private readonly _field = this._cell.ref;
	private readonly _reports = this._cell.reports;
	public readonly labelable: BrnLabelableRef = brnLabelableCell('field');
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
	private readonly _formField = brnFormFieldPort(this, this._reports);

	ngOnChanges(changes: SimpleChanges<BrnField>): void {
		const program = this._cell.program;
		if (changes.nameInput !== undefined) program.send({ type: 'name-input-changed', name: this.nameInput() ?? null });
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
			program.send({ type: 'touched-input-changed', touched: this.touchedInput() ?? null });
		}
		if (changes.dirtyInput !== undefined)
			program.send({ type: 'dirty-input-changed', dirty: this.dirtyInput() ?? null });
		if (changes.validationMode !== undefined) {
			program.send({ type: 'validation-mode-input-changed', mode: this.validationMode() ?? null });
		}
		if (changes.showErrors !== undefined) {
			program.send({ type: 'show-errors-input-changed', shows: this.showErrors() ?? null });
		}
		if (changes.validationDebounceTime === undefined) return;
		const debounce = this.validationDebounceTime();
		program.send({ type: 'debounce-input-changed', debounce: debounce === undefined ? null : brnMs(debounce) });
	}

	ngOnInit(): void {
		this._form?.fieldRegistered(this._source, untracked(this.name), this._formField);
	}

	public send(event: BrnFieldReportEvent<BrnFieldControlHandle>): void {
		this._field.send(event);
	}

	public watchDisabled(watcher: BrnFieldWatcher): void {
		this._field.watchDisabled(watcher);
	}

	public unwatchDisabled(watcher: BrnFieldWatcher): void {
		this._field.unwatchDisabled(watcher);
	}

	public watchDisplay(watcher: BrnFieldDisplayWatcher): void {
		this._field.watchDisplay(watcher);
	}

	public unwatchDisplay(watcher: BrnFieldDisplayWatcher): void {
		this._field.unwatchDisplay(watcher);
	}

	public value(): unknown {
		const handle = this._handle();
		return handle === null ? untracked(this.validityData).value : handle.value();
	}

	public formValue(): unknown {
		const handle = this._handle();
		return handle === null ? untracked(this.validityData).value : handle.formValue();
	}

	public focusTarget(): HTMLElement | null {
		return this._handle()?.focusTarget() ?? null;
	}

	private _handle(): BrnFieldControlHandle | null {
		return brnFieldHandleOf(brnFieldControlOf(untracked(this.state)));
	}

	public validateNow(): void {
		this._field.send({ type: 'validate-called', value: this.value() });
	}
}
