import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	output,
	untracked,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import {
	BRN_QUESTIONNAIRE_CHOICE,
	type BrnQuestionnaireAnswerRef,
	brnQuestionnaireItemParent,
} from './brn-questionnaire-token';
import { brnQuestionnaireAnswerKeyShortcuts } from './model/brn-questionnaire-keys';
import type { BrnQuestionnaireAnswerFacts } from './model/brn-questionnaire-model';
import {
	brnQuestionnaireChecked,
	brnQuestionnaireInvalid,
	brnQuestionnaireItemAnswers,
	brnQuestionnaireItemDisabled,
	brnQuestionnaireShortcut,
} from './model/brn-questionnaire-views';

const flag = (value: unknown): boolean => value !== undefined && value !== null && booleanAttribute(value);
const optionalFlag = (value: unknown): boolean | undefined =>
	value === undefined || value === null ? undefined : booleanAttribute(value);

@Directive({
	selector: 'label[brnQuestionnaireChoice]',
	exportAs: 'brnQuestionnaireChoice',
	providers: [{ provide: BRN_QUESTIONNAIRE_CHOICE, useExisting: forwardRef(() => BrnQuestionnaireChoice) }],
	host: {
		'[attr.data-checked]': 'checked() ? "" : null',
		'[attr.data-unchecked]': 'checked() ? null : ""',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.data-invalid]': 'invalid() ? "" : null',
		'[attr.data-type]': 'type()',
		'[attr.data-shortcut]': 'shortcut()',
	},
})
export class BrnQuestionnaireChoice implements OnChanges, OnInit {
	private readonly _program = brnQuestionnaireParent();
	private readonly _item = brnQuestionnaireItemParent();
	private readonly _element = inject<ElementRef<HTMLLabelElement>>(ElementRef).nativeElement;

	public readonly value = input.required<string>();
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: flag });
	public readonly defaultChecked = input<boolean, unknown>(false, { transform: flag });
	public readonly checkedInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'checked',
		transform: optionalFlag,
	});

	public readonly checkedChange = output<Event>();

	private readonly _generatedId = inject(BrnIds).next('brn-questionnaire-choice-');
	public readonly inputId = computed(() => this._generatedId);

	public readonly ref: BrnQuestionnaireAnswerRef = {
		element: this._element,
		sync: () => {
			const control = this._program.control(this.ref);
			if (control !== null && control.checked !== untracked(this.checked)) control.checked = untracked(this.checked);
		},
	};

	private readonly _data = this._program.data;
	private readonly _owner = computed(() => this._program.entryOf(this._item.ref));
	private readonly _entry = computed(() => this._program.answerOf(this.ref));

	public readonly checked = computed(() => {
		const entry = this._entry();
		return entry !== null && brnQuestionnaireChecked(this._data(), entry);
	});
	public readonly disabled = computed(() => {
		const owner = this._owner();
		return this.disabledInput() || (owner !== null && brnQuestionnaireItemDisabled(owner));
	});
	public readonly invalid = computed(() => {
		const owner = this._owner();
		return owner !== null && brnQuestionnaireInvalid(this._data(), owner);
	});
	public readonly type = computed(() => (this._owner()?.facts.multiple === true ? 'checkbox' : 'radio'));
	public readonly shortcut = computed(() => {
		const entry = this._entry();
		return entry === null ? null : brnQuestionnaireShortcut(this._data(), this._program.context(), entry);
	});
	public readonly inputName = computed(() => {
		const owner = this._owner();
		return owner === null || owner.skipped ? null : owner.facts.name;
	});
	public readonly inputRequired = computed(() => {
		const owner = this._owner();
		if (owner === null || !owner.facts.required || owner.facts.multiple) return false;
		return !brnQuestionnaireItemAnswers(this._data(), owner).some((answer) => answer.facts.kind === 'input');
	});
	public readonly inputKeyShortcuts = computed(() =>
		brnQuestionnaireAnswerKeyShortcuts(this.shortcut(), !this.disabled() && this.checked()),
	);
	public readonly defaultCheckedAttribute = computed(() => this.checkedInput() ?? this.defaultChecked());

	private readonly _facts = computed<BrnQuestionnaireAnswerFacts>(() => ({
		kind: 'choice',
		value: this.value(),
		ownDisabled: this.disabledInput(),
		defaultChecked: this.defaultChecked(),
		controlled: this.checkedInput() ?? null,
	}));

	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._program.send({ type: 'answer-removed', answer: this.ref });
	});

	public ngOnInit(): void {
		this._program.send({
			type: 'answer-added',
			answer: this.ref,
			item: this._item.ref,
			index: this._program.answerIndex(this._item.ref, this._element),
			facts: this._facts(),
			text: '',
		});
	}

	public ngOnChanges(): void {
		this._program.send({ type: 'answer-facts-changed', answer: this.ref, facts: this._facts() });
	}

	public changed(event: Event): void {
		this.checkedChange.emit(event);
	}
}
