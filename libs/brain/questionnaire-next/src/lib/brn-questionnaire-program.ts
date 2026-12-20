import {
	afterNextRender,
	computed,
	DestroyRef,
	ElementRef,
	EnvironmentInjector,
	inject,
	Injectable,
	Injector,
	untracked,
} from '@angular/core';
import { brnDevMode, brnProgram } from '@spartan-ng/brain/core';
import { brnQuestionnairePlace } from './brn-questionnaire-dom';
import {
	BRN_QUESTIONNAIRE_ROOT,
	brnQuestionnaireMutableValue,
	type BrnQuestionnaireAnswerRef,
	type BrnQuestionnaireItemRef,
	type BrnQuestionnaireProgramCommand,
	type BrnQuestionnaireProgramEvent,
	type BrnQuestionnaireProgramState,
} from './brn-questionnaire-token';
import {
	brnInitialQuestionnaireState,
	type BrnQuestionnaireAnswerEntry,
	type BrnQuestionnaireItemEntry,
	type BrnQuestionnaireResult,
} from './model/brn-questionnaire-model';
import { nextBrnQuestionnaireState } from './model/brn-questionnaire-steps';
import { brnQuestionnaireData } from './model/brn-questionnaire-views';

type Item = BrnQuestionnaireItemRef;
type Answer = BrnQuestionnaireAnswerRef;
type ItemEntry = BrnQuestionnaireItemEntry<Item, Answer, unknown, unknown>;

const NO_ROOT =
	'BrnQuestionnaire: a questionnaire part is outside a questionnaire. ' +
	'It reads the active item and the answers from the form with brnQuestionnaire. ' +
	'Fix: place it inside `<form brnQuestionnaire>`.';

@Injectable()
export class BrnQuestionnaireProgram {
	private readonly _injector = inject(Injector);
	private readonly _environment = inject(EnvironmentInjector);
	private readonly _form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
	private readonly _root = computed(() => this._injector.get(BRN_QUESTIONNAIRE_ROOT));
	public readonly context = computed(() => this._root().context());
	private readonly _program = brnProgram<
		BrnQuestionnaireProgramState,
		BrnQuestionnaireProgramEvent,
		BrnQuestionnaireProgramCommand,
		BrnQuestionnaireResult
	>({
		initial: brnInitialQuestionnaireState(null),
		update: (state, event) => nextBrnQuestionnaireState(state, event, untracked(this.context)),
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly data = computed(() => brnQuestionnaireData(this.state()));

	public entryOf(item: Item): ItemEntry | null {
		return this.data().items.find((entry) => entry.item === item) ?? null;
	}

	public answerOf(answer: Answer): BrnQuestionnaireAnswerEntry<Item, Answer> | null {
		return this.data().answers.find((entry) => entry.answer === answer) ?? null;
	}

	public itemIndex(element: HTMLElement): number {
		return brnQuestionnairePlace(
			untracked(this.data).items.map((entry) => entry.item.element),
			element,
		);
	}

	public answerIndex(item: Item, element: HTMLElement): number {
		const siblings = untracked(this.data).answers.filter((entry) => entry.item === item);
		return brnQuestionnairePlace(
			siblings.map((entry) => entry.answer.element),
			element,
		);
	}

	public itemAt(target: EventTarget | null): Item | null {
		return untracked(this.data).items.find((entry) => entry.item.element === target)?.item ?? null;
	}

	public answerAt(target: EventTarget | null): Answer | null {
		return untracked(this.data).answers.find((entry) => entry.control?.element === target)?.answer ?? null;
	}

	public control(answer: Answer): HTMLInputElement | null {
		const element = untracked(this.data).answers.find((entry) => entry.answer === answer)?.control?.element;
		return element instanceof HTMLInputElement ? element : null;
	}

	private _afterRender(callback: () => void): void {
		if (this._environment.destroyed) return;
		afterNextRender(callback, { injector: this._injector });
	}

	private _run(command: BrnQuestionnaireProgramCommand): void {
		switch (command.type) {
			case 'report-item': {
				untracked(this._root).itemReported(command.name);
				return;
			}
			case 'focus-item': {
				this._afterRender(() => {
					command.item.element.focus();
				});
				return;
			}
			case 'focus-answer': {
				this._afterRender(() => {
					this.control(command.answer)?.focus();
				});
				return;
			}
			case 'focus-answer-now': {
				this.control(command.answer)?.focus();
				return;
			}
			case 'click-answer': {
				this.control(command.answer)?.click();
				return;
			}
			case 'report-validity': {
				const control = this.control(command.answer);
				control?.focus();
				control?.reportValidity();
				return;
			}
			case 'write-input': {
				const control = this.control(command.answer);
				if (control !== null && control.value !== command.text) control.value = command.text;
				return;
			}
			case 'restore-input': {
				this._afterRender(() => {
					const entry = this.answerOf(command.answer);
					if (entry?.facts.kind === 'input' && entry.facts.controlled !== null) {
						this._run({ type: 'write-input', answer: command.answer, text: entry.facts.controlled });
					}
				});
				return;
			}
			case 'sync-answers': {
				for (const answer of command.answers) answer.sync();
				return;
			}
			case 'submit-form': {
				this._afterRender(() => {
					this._form.requestSubmit();
				});
				return;
			}
			case 'await-render': {
				this._afterRender(() => {
					this._program.send({ type: 'rendered' });
				});
				return;
			}
			case 'emit-value': {
				command.change(brnQuestionnaireMutableValue(command.value));
				return;
			}
			case 'emit-touched': {
				command.touch();
				return;
			}
			case 'emit-status': {
				command.item.statusChanged(command.status);
				return;
			}
			case 'warn': {
				if (brnDevMode) {
					console.warn(
						`BrnQuestionnaire: ${command.message.replace(/\.$/, '')}. ` +
							'The rendered questionnaire and its `items` disagree. ' +
							'Fix: give each `brnQuestionnaireItem` and `brnQuestionnaireChoice` the same entry as in `items`.',
					);
				}
				return;
			}
		}
	}
}

export function brnQuestionnaireParent(): BrnQuestionnaireProgram {
	const program = inject(BrnQuestionnaireProgram, { optional: true });
	if (program === null) throw new Error(NO_ROOT);
	return program;
}
