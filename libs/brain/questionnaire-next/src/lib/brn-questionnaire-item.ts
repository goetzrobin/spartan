import {
	booleanAttribute,
	computed,
	contentChildren,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	HostAttributeToken,
	inject,
	input,
	type OnChanges,
	type OnInit,
	output,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { injectBrnQuestionnaireConfig } from './brn-questionnaire-config';
import { BrnQuestionnaireDescription } from './brn-questionnaire-description';
import { BrnQuestionnaireError } from './brn-questionnaire-error';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import {
	BRN_QUESTIONNAIRE_ITEM,
	type BrnQuestionnaireChangeFn,
	type BrnQuestionnaireItemHost,
	type BrnQuestionnaireItemRef,
	type BrnQuestionnaireItemValue,
	type BrnQuestionnaireTouchFn,
} from './brn-questionnaire-token';
import type { BrnQuestionnaireItemFacts, BrnQuestionnaireItemStatus } from './model/brn-questionnaire-model';
import {
	brnQuestionnaireCanAdvance,
	brnQuestionnaireInvalid,
	brnQuestionnaireItemActive,
	brnQuestionnaireItemAnswers,
	brnQuestionnaireItemDisabled,
	brnQuestionnairePosition,
	brnQuestionnaireStatus,
} from './model/brn-questionnaire-views';

const flag = (value: unknown): boolean => value !== undefined && value !== null && booleanAttribute(value);

@Directive({
	selector: 'fieldset[brnQuestionnaireItem]',
	exportAs: 'brnQuestionnaireItem',
	providers: [
		{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BrnQuestionnaireItem), multi: true },
		{ provide: BRN_QUESTIONNAIRE_ITEM, useExisting: forwardRef(() => BrnQuestionnaireItem) },
	],
	host: {
		tabindex: '-1',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'[attr.aria-keyshortcuts]': '_keyShortcuts()',
		'[attr.data-active]': 'active() ? "" : null',
		'[attr.data-multiple]': 'multiple() ? "" : null',
		'[attr.data-status]': 'status()',
		'[attr.disabled]': 'disabled() || null',
		'[attr.hidden]': '!active() || null',
		'[attr.inert]': '!active() || null',
		'[attr.name]': '_nameAttribute()',
		'(focusout)': '_focusLeft()',
	},
})
export class BrnQuestionnaireItem implements BrnQuestionnaireItemHost, ControlValueAccessor, OnChanges, OnInit {
	private readonly _program = brnQuestionnaireParent();
	private readonly _element = inject<ElementRef<HTMLFieldSetElement>>(ElementRef).nativeElement;
	private readonly _hostName = inject(new HostAttributeToken('name'), { optional: true });
	private readonly _config = injectBrnQuestionnaireConfig();
	private readonly _hostRequired = inject(new HostAttributeToken('required'), { optional: true }) !== null;
	private readonly _hostDisabled = inject(new HostAttributeToken('disabled'), { optional: true }) !== null;

	public readonly nameInput = input.required<string>({ alias: 'name' });
	public readonly multiple = input<boolean, unknown>(false, { transform: flag });
	public readonly requiredInput = input<boolean, unknown>(false, { alias: 'required', transform: flag });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: flag });
	public readonly itemInvalid = input<boolean, unknown>(false, { transform: flag });
	public readonly ariaDescribedBy = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly ariaKeyShortcuts = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-keyshortcuts',
		transform: brnOptional,
	});

	public readonly statusChange = output<BrnQuestionnaireItemStatus>();

	public readonly ref: BrnQuestionnaireItemRef = {
		element: this._element,
		statusChanged: (status) => {
			this.statusChange.emit(status);
		},
	};

	private readonly _descriptions = contentChildren(BrnQuestionnaireDescription, { descendants: true });
	private readonly _errors = contentChildren(BrnQuestionnaireError, { descendants: true });

	public readonly name = computed(() => this._hostName ?? this.nameInput());
	protected readonly _nameAttribute = computed(() => (this._config.itemNameAttribute ? this.name() : null));
	public readonly required = computed(() => this._hostRequired || this.requiredInput());
	private readonly _facts = computed<BrnQuestionnaireItemFacts>(() => ({
		name: this.name(),
		required: this.required(),
		disabled: this._hostDisabled || this.disabledInput(),
		multiple: this.multiple(),
		externallyInvalid: this.itemInvalid(),
	}));
	private readonly _entry = computed(() => this._program.entryOf(this.ref));
	private readonly _data = this._program.data;

	public readonly active = computed(() => {
		const entry = this._entry();
		return entry !== null && brnQuestionnaireItemActive(this._data(), entry);
	});
	public readonly disabled = computed(() => {
		const entry = this._entry();
		return entry === null ? this._facts().disabled : brnQuestionnaireItemDisabled(entry);
	});
	public readonly status = computed((): BrnQuestionnaireItemStatus => {
		const entry = this._entry();
		return entry === null ? 'unanswered' : brnQuestionnaireStatus(this._data(), entry);
	});
	public readonly invalid = computed(() => {
		const entry = this._entry();
		return entry !== null && brnQuestionnaireInvalid(this._data(), entry);
	});
	public readonly shortcuts = computed(() => this._program.context().shortcuts);

	protected readonly _describedBy = computed(
		() =>
			[
				...this._descriptions().map((description) => description.descriptionId()),
				...(this.invalid() ? this._errors().map((error) => error.errorId()) : []),
				this.ariaDescribedBy(),
			]
				.filter((id) => id !== undefined)
				.join(' ') || null,
	);

	protected readonly _keyShortcuts = computed(() => {
		const entry = this._entry();
		const active = this.active();
		const position = brnQuestionnairePosition(this._data(), this._program.context());
		const answers = entry === null ? 0 : brnQuestionnaireItemAnswers(this._data(), entry).length;
		return (
			[
				this.ariaKeyShortcuts(),
				active ? 'Meta+Enter Control+Enter' : undefined,
				active && answers > 0 ? 'ArrowUp ArrowDown' : undefined,
				active && !position.first ? 'ArrowLeft' : undefined,
				active && entry !== null && brnQuestionnaireCanAdvance(this._data(), this._program.context(), entry)
					? 'ArrowRight'
					: undefined,
			]
				.filter((part) => part !== undefined)
				.join(' ') || null
		);
	});

	protected readonly _registered = this._program.send({
		type: 'item-added',
		item: this.ref,
		index: this._program.itemIndex(this._element),
		facts: {
			name: this._hostName ?? '',
			required: this._hostRequired,
			disabled: this._hostDisabled,
			multiple: false,
			externallyInvalid: false,
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._program.send({ type: 'item-removed', item: this.ref });
	});

	public ngOnChanges(): void {
		this._program.send({ type: 'item-facts-changed', item: this.ref, facts: this._facts() });
	}

	public ngOnInit(): void {
		this._program.send({ type: 'item-placed', item: this.ref, index: this._program.itemIndex(this._element) });
	}

	public writeValue(value: BrnQuestionnaireItemValue | null): void {
		this._program.send({ type: 'value-written', item: this.ref, value });
	}

	public registerOnChange(change: BrnQuestionnaireChangeFn): void {
		this._program.send({ type: 'change-registered', item: this.ref, change });
	}

	public registerOnTouched(touch: BrnQuestionnaireTouchFn): void {
		this._program.send({ type: 'touch-registered', item: this.ref, touch });
	}

	public setDisabledState(disabled: boolean): void {
		this._program.send({ type: 'form-disabled-set', item: this.ref, disabled });
	}

	protected _focusLeft(): void {
		this._program.send({ type: 'item-focus-left', item: this.ref });
	}
}
