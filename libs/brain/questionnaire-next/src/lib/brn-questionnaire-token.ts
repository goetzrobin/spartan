import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnQuestionnaireChoice } from './brn-questionnaire-choice';
import type {
	BrnQuestionnaireCommand,
	BrnQuestionnaireContext,
	BrnQuestionnaireEvent,
	BrnQuestionnaireItemStatus,
	BrnQuestionnaireState,
	BrnQuestionnaireValue,
} from './model/brn-questionnaire-model';

export type BrnQuestionnaireItemValue = string | string[];
export type BrnQuestionnaireChangeFn = (value: BrnQuestionnaireItemValue) => void;
export type BrnQuestionnaireTouchFn = () => void;

export interface BrnQuestionnaireItemRef {
	readonly element: HTMLElement;
	statusChanged(status: BrnQuestionnaireItemStatus): void;
}

export interface BrnQuestionnaireAnswerRef {
	readonly element: HTMLElement;
	sync(): void;
}

export type BrnQuestionnaireProgramState = BrnQuestionnaireState<
	BrnQuestionnaireItemRef,
	BrnQuestionnaireAnswerRef,
	BrnQuestionnaireChangeFn,
	BrnQuestionnaireTouchFn
>;
export type BrnQuestionnaireProgramEvent = BrnQuestionnaireEvent<
	BrnQuestionnaireItemRef,
	BrnQuestionnaireAnswerRef,
	BrnQuestionnaireChangeFn,
	BrnQuestionnaireTouchFn
>;
export type BrnQuestionnaireProgramCommand = BrnQuestionnaireCommand<
	BrnQuestionnaireItemRef,
	BrnQuestionnaireAnswerRef,
	BrnQuestionnaireChangeFn,
	BrnQuestionnaireTouchFn
>;

export interface BrnQuestionnaireRootRef {
	readonly context: Signal<BrnQuestionnaireContext>;
	readonly formId: Signal<string>;
	itemReported(name: string): void;
}

export interface BrnQuestionnaireItemHost {
	readonly ref: BrnQuestionnaireItemRef;
}

export const BRN_QUESTIONNAIRE_ROOT = new InjectionToken<BrnQuestionnaireRootRef>('BrnQuestionnaire');
export const BRN_QUESTIONNAIRE_ITEM = new InjectionToken<BrnQuestionnaireItemHost>('BrnQuestionnaireItem');
export const BRN_QUESTIONNAIRE_CHOICE = new InjectionToken<BrnQuestionnaireChoice>('BrnQuestionnaireChoice');

const NO_ITEM =
	'BrnQuestionnaire: an item part is outside a questionnaire item. ' +
	'It reads its answers and validity from the fieldset with brnQuestionnaireItem. ' +
	'Fix: place it inside `<fieldset brnQuestionnaireItem>`.';
const NO_CHOICE =
	'BrnQuestionnaire: a choice part is outside a questionnaire choice. ' +
	'It reads its checked state and shortcut from the label with brnQuestionnaireChoice. ' +
	'Fix: place it inside `<label brnQuestionnaireChoice>`.';

export function brnQuestionnaireItemParent(): BrnQuestionnaireItemHost {
	const item = inject(BRN_QUESTIONNAIRE_ITEM, { optional: true });
	if (item === null) throw new Error(NO_ITEM);
	return item;
}

export function brnQuestionnaireChoiceParent(): BrnQuestionnaireChoice {
	const choice = inject(BRN_QUESTIONNAIRE_CHOICE, { optional: true });
	if (choice === null) throw new Error(NO_CHOICE);
	return choice;
}

export function brnQuestionnaireMutableValue(value: BrnQuestionnaireValue): BrnQuestionnaireItemValue {
	return typeof value === 'string' ? value : [...value];
}
