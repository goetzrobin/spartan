import {
	afterNextRender,
	booleanAttribute,
	computed,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	output,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { injectBrnQuestionnaireConfig } from './brn-questionnaire-config';
import { brnQuestionnaireRadio, brnQuestionnaireTextEntry } from './brn-questionnaire-dom';
import { BrnQuestionnaireProgram } from './brn-questionnaire-program';
import {
	BRN_QUESTIONNAIRE_ROOT,
	type BrnQuestionnaireAnswerRef,
	type BrnQuestionnaireItemRef,
	type BrnQuestionnaireProgramEvent,
	type BrnQuestionnaireRootRef,
} from './brn-questionnaire-token';
import { brnQuestionnaireShortcutOfKey } from './model/brn-questionnaire-keys';
import type {
	BrnQuestionnaireContext,
	BrnQuestionnaireItemDefinition,
	BrnQuestionnaireKeyTarget,
	BrnQuestionnaireShortcutMode,
} from './model/brn-questionnaire-model';
import {
	brnQuestionnaireActiveRequired,
	brnQuestionnaireActiveStatus,
	brnQuestionnairePosition,
} from './model/brn-questionnaire-views';

const COMPOSING = 229;

type Target = BrnQuestionnaireKeyTarget<BrnQuestionnaireItemRef, BrnQuestionnaireAnswerRef>;

@Directive({
	selector: 'form[brnQuestionnaire]',
	exportAs: 'brnQuestionnaire',
	providers: [
		BrnQuestionnaireProgram,
		{ provide: BRN_QUESTIONNAIRE_ROOT, useExisting: forwardRef(() => BrnQuestionnaire) },
	],
	host: {
		'[attr.id]': 'formId()',
		'[attr.data-shortcuts]': 'shortcuts() ?? null',
		'[attr.tabindex]': 'shortcuts() ? -1 : null',
		'[attr.novalidate]': 'noValidate() ? "" : null',
		'[attr.data-current]': 'current()',
		'[attr.data-total]': 'total()',
		'[attr.data-first]': 'first() ? "" : null',
		'[attr.data-last]': 'last() ? "" : null',
		'(keydown)': '_keyDown($event)',
		'(submit)': '_submitted($event)',
		'(reset)': '_reset($event)',
	},
})
export class BrnQuestionnaire implements BrnQuestionnaireRootRef, OnChanges, OnInit {
	private readonly _program = inject(BrnQuestionnaireProgram);
	private readonly _config = injectBrnQuestionnaireConfig();
	private readonly _generatedId = inject(BrnIds).next('brn-questionnaire-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly formId = computed(() => this.id() ?? this._generatedId);

	public readonly items = input<
		readonly BrnQuestionnaireItemDefinition[] | undefined,
		BrnUnset<readonly BrnQuestionnaireItemDefinition[]>
	>(undefined, { transform: brnOptional });
	public readonly defaultItem = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly item = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly shortcuts = input<BrnQuestionnaireShortcutMode | undefined, BrnUnset<BrnQuestionnaireShortcutMode>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly noValidate = input<boolean, unknown>(true, {
		transform: (value: unknown) => value === undefined || value === null || booleanAttribute(value),
	});

	public readonly initialNavigation = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});

	public readonly shortcutsWithoutChoices = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});

	public readonly itemChange = output<string>();

	public readonly context = computed<BrnQuestionnaireContext>(() => ({
		definitions: this.items() ?? null,
		defaultItem: this.defaultItem() ?? null,
		shortcuts: this.shortcuts() ?? null,
		nativeValidation: !this.noValidate(),
		initialNavigation: this.initialNavigation() ?? this._config.initialNavigation,
		shortcutsWithoutChoices: this.shortcutsWithoutChoices() ?? this._config.shortcutsWithoutChoices,
	}));

	private readonly _position = computed(() => brnQuestionnairePosition(this._program.data(), this.context()));
	public readonly activeItemName = computed(() => this._program.data().active);
	public readonly activeItemRequired = computed(() =>
		brnQuestionnaireActiveRequired(this._program.data(), this.context()),
	);
	public readonly activeItemStatus = computed(() => brnQuestionnaireActiveStatus(this._program.data(), this.context()));
	public readonly total = computed(() => this._position().total);
	public readonly current = computed(() => this._position().current);
	public readonly first = computed(() => this._position().first);
	public readonly last = computed(() => this._position().last);

	constructor() {
		afterNextRender(() => {
			this._program.send({ type: 'rendered' });
		});
	}

	public ngOnInit(): void {
		this._program.send({ type: 'inputs-changed', item: { kind: 'set', name: this.item() ?? null } });
	}

	public ngOnChanges(changes: SimpleChanges): void {
		const item = changes['item'];
		if (item !== undefined && !item.firstChange) {
			this._program.send({ type: 'inputs-changed', item: { kind: 'set', name: this.item() ?? null } });
			return;
		}
		const collection = [changes['items'], changes['defaultItem']].some(
			(change) => change !== undefined && !change.firstChange,
		);
		if (collection) this._program.send({ type: 'inputs-changed', item: { kind: 'unchanged' } });
	}

	public itemReported(name: string): void {
		this.itemChange.emit(name);
	}

	protected _submitted(event: Event): void {
		const outcome = this._program.send({ type: 'submitted' });
		if (outcome.kind === 'stepped' && outcome.result.prevent) event.preventDefault();
	}

	protected _reset(event: Event): void {
		if (event.defaultPrevented) return;
		this._program.send({ type: 'reset' });
	}

	protected _keyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented || event.isComposing || event.keyCode === COMPOSING) return;
		const message = this._keyEvent(event, this._target(event.target));
		if (message === null) return;
		const outcome = this._program.send(message);
		if (outcome.kind === 'stepped' && outcome.result.prevent) event.preventDefault();
	}

	private _keyEvent(event: KeyboardEvent, target: Target): BrnQuestionnaireProgramEvent | null {
		const modified = event.metaKey || event.ctrlKey;
		if (event.key === 'Enter' && modified && !event.altKey && !event.shiftKey) {
			return { type: 'confirm-key-pressed', repeat: event.repeat } as const;
		}
		if (modified || event.altKey) return null;
		switch (event.key) {
			case 'ArrowUp':
			case 'ArrowDown': {
				return {
					type: 'vertical-arrow-pressed',
					step: event.key === 'ArrowDown' ? 'next' : 'previous',
					target,
				} as const;
			}
			case 'ArrowLeft':
			case 'ArrowRight': {
				const step = event.key === 'ArrowRight' ? 'next' : 'previous';
				return { type: 'horizontal-arrow-pressed', step, repeat: event.repeat, target } as const;
			}
			case 'Enter': {
				return { type: 'enter-pressed', repeat: event.repeat, target } as const;
			}
		}
		const mode = this.shortcuts();
		const shortcut = mode === undefined ? null : brnQuestionnaireShortcutOfKey(event.key, mode);
		return shortcut === null ? null : ({ type: 'shortcut-pressed', shortcut, repeat: event.repeat, target } as const);
	}

	private _target(target: EventTarget | null): Target {
		const answer = this._program.answerAt(target);
		const textEntry = brnQuestionnaireTextEntry(target);
		const radio = brnQuestionnaireRadio(target);
		if (answer !== null) return { kind: 'answer', answer, textEntry, radio } as const;
		const item = this._program.itemAt(target);
		if (item !== null) return { kind: 'item', item } as const;
		return { kind: 'other', textEntry, radio } as const;
	}
}
