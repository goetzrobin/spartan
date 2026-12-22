import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
} from '@angular/core';
import { BrnIds, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { brnQuestionnaireNativeValid } from './brn-questionnaire-dom';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import {
	BRN_QUESTIONNAIRE_ROOT,
	type BrnQuestionnaireAnswerRef,
	brnQuestionnaireItemParent,
} from './brn-questionnaire-token';
import { brnQuestionnaireAnswerKeyShortcuts } from './model/brn-questionnaire-keys';
import type { BrnQuestionnaireAnswerFacts, BrnQuestionnaireInputType } from './model/brn-questionnaire-model';
import {
	brnQuestionnaireAnswerDisabled,
	brnQuestionnaireChecked,
	brnQuestionnaireInputFilled,
	brnQuestionnaireInvalid,
} from './model/brn-questionnaire-views';

const NAVIGABLE: readonly BrnQuestionnaireInputType[] = ['email', 'password', 'search', 'tel', 'text', 'url'];
const flag = (value: unknown): boolean => value !== undefined && value !== null && booleanAttribute(value);

@Directive({
	selector: 'input[brnQuestionnaireInput]',
	exportAs: 'brnQuestionnaireInput',
	host: {
		'[attr.id]': '_generatedId',
		'[attr.name]': 'selected() ? _owner()?.facts?.name ?? null : null',
		'[attr.form]': 'selected() ? _root.formId() : ""',
		'[attr.type]': 'type()',
		'[attr.value]': 'value() ?? defaultValue() ?? null',
		'[attr.disabled]': 'disabled() || null',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'[attr.aria-keyshortcuts]': '_keyShortcuts()',
		'[attr.data-filled]': 'filled() ? "" : null',
		'[attr.data-empty]': 'filled() ? null : ""',
		'(input)': '_typed()',
		'(change)': '_typed()',
	},
})
export class BrnQuestionnaireInput implements OnChanges, OnInit {
	private readonly _program = brnQuestionnaireParent();
	protected readonly _root = inject(BRN_QUESTIONNAIRE_ROOT);
	private readonly _item = brnQuestionnaireItemParent();
	private readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	protected readonly _generatedId = inject(BrnIds).next('brn-questionnaire-input-');

	public readonly type = input<BrnQuestionnaireInputType, BrnUnset<BrnQuestionnaireInputType>>('text', {
		transform: (value: BrnUnset<BrnQuestionnaireInputType>) => value ?? 'text',
	});
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: flag });
	public readonly value = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly defaultValue = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });

	public readonly ref: BrnQuestionnaireAnswerRef = {
		element: this._element,
		sync: () => undefined,
	};

	private readonly _data = this._program.data;
	protected readonly _owner = computed(() => this._program.entryOf(this._item.ref));
	private readonly _entry = computed(() => this._program.answerOf(this.ref));

	public readonly disabled = computed(() => {
		const entry = this._entry();
		return entry === null ? this.disabledInput() : brnQuestionnaireAnswerDisabled(this._data(), entry);
	});
	public readonly invalid = computed(() => {
		const owner = this._owner();
		return owner !== null && brnQuestionnaireInvalid(this._data(), owner);
	});
	public readonly filled = computed(() => {
		const entry = this._entry();
		return entry !== null && brnQuestionnaireInputFilled(entry);
	});
	public readonly selected = computed(() => {
		const entry = this._entry();
		return entry !== null && brnQuestionnaireChecked(this._data(), entry);
	});
	protected readonly _keyShortcuts = computed(() =>
		brnQuestionnaireAnswerKeyShortcuts(null, !this.disabled() && this.filled() && this.selected()),
	);

	private readonly _facts = computed<BrnQuestionnaireAnswerFacts>(() => ({
		kind: 'input',
		ownDisabled: this.disabledInput(),
		navigable: NAVIGABLE.includes(this.type()),
		defaultValue: this.defaultValue() ?? null,
		controlled: this.value() ?? null,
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
			text: this.value() ?? this.defaultValue() ?? this._element.value,
		});
	}

	public ngOnChanges(): void {
		this._program.send({ type: 'answer-facts-changed', answer: this.ref, facts: this._facts() });
	}

	protected _typed(): void {
		this._program.send({
			type: 'input-typed',
			answer: this.ref,
			text: this._element.value,
			nativeValid: brnQuestionnaireNativeValid(this._element),
		});
	}
}
