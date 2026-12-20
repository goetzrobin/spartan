import { brnDraftCommand, brnDraftPrevent, type BrnQuestionnaireDraft } from './brn-questionnaire-draft';
import { brnQuestionnaireHasValue } from './brn-questionnaire-keys';
import type {
	BrnQuestionnaireAnswerEntry,
	BrnQuestionnaireContext,
	BrnQuestionnaireKeyTarget,
	BrnQuestionnaireStep,
} from './brn-questionnaire-model';
import { brnConfirm, brnGoNext, brnGoPrevious } from './brn-questionnaire-navigation';
import {
	brnQuestionnaireActiveEntry,
	brnQuestionnaireAnswerFilled,
	brnQuestionnaireCanAdvance,
	brnQuestionnaireItemAnswers,
	brnQuestionnaireShortcut,
} from './brn-questionnaire-views';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;
type Target<I, A> = BrnQuestionnaireKeyTarget<I, A>;

function isRadio<I, A, C, T>(draft: Draft<I, A, C, T>, answer: BrnQuestionnaireAnswerEntry<I, A>): boolean {
	const owner = draft.data.items.find((entry) => entry.item === answer.item);
	return answer.facts.kind === 'choice' && owner !== undefined && !owner.facts.multiple;
}

function textEntry<I, A>(target: Target<I, A>): boolean {
	switch (target.kind) {
		case 'answer':
		case 'other': {
			return target.textEntry;
		}
		case 'item': {
			return false;
		}
	}
}

function radio<I, A>(target: Target<I, A>): boolean {
	switch (target.kind) {
		case 'answer':
		case 'other': {
			return target.radio;
		}
		case 'item': {
			return false;
		}
	}
}

function emptyNavigable<I, A>(answer: BrnQuestionnaireAnswerEntry<I, A> | undefined): boolean {
	return answer?.facts.kind === 'input' && answer.facts.navigable && !brnQuestionnaireHasValue(answer.text);
}

function activate<I, A, C, T>(draft: Draft<I, A, C, T>, answer: BrnQuestionnaireAnswerEntry<I, A>): Draft<I, A, C, T> {
	const focused = brnDraftCommand(draft, { type: 'focus-answer-now', answer: answer.answer });
	return answer.facts.kind === 'choice'
		? brnDraftCommand(focused, { type: 'click-answer', answer: answer.answer })
		: focused;
}

export function brnVerticalArrow<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	step: BrnQuestionnaireStep,
	target: Target<I, A>,
): Draft<I, A, C, T> {
	const active = brnQuestionnaireActiveEntry(draft.data, context);
	if (active === null) return draft;
	const answers = brnQuestionnaireItemAnswers(draft.data, active);
	const index = target.kind === 'answer' ? answers.findIndex((answer) => answer.answer === target.answer) : -1;
	const current = answers[index];
	const onItem = target.kind === 'item' && target.item === active.item;
	if (answers.length === 0 || (textEntry(target) && !emptyNavigable(current)) || (index < 0 && !onItem)) return draft;
	const fallback = step === 'next' ? answers[0] : answers[answers.length - 1];
	const next =
		index < 0
			? (answers.find((answer) => brnQuestionnaireAnswerFilled(draft.data, answer)) ?? fallback)
			: answers[(index + (step === 'next' ? 1 : -1) + answers.length) % answers.length];
	if (next === undefined || next === current) return draft;
	if (index >= 0 && radio(target) && isRadio(draft, next)) return draft;
	const focused = brnDraftCommand(brnDraftPrevent(draft), { type: 'focus-answer-now', answer: next.answer });
	return isRadio(draft, next) ? brnDraftCommand(focused, { type: 'click-answer', answer: next.answer }) : focused;
}

export function brnHorizontalArrow<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	step: BrnQuestionnaireStep,
	repeat: boolean,
	target: Target<I, A>,
): Draft<I, A, C, T> {
	const active = brnQuestionnaireActiveEntry(draft.data, context);
	if (active === null || textEntry(target) || radio(target)) return draft;
	const prevented = brnDraftPrevent(draft);
	if (repeat) return prevented;
	if (step === 'previous') return brnGoPrevious(prevented, context);
	return brnQuestionnaireCanAdvance(draft.data, context, active) ? brnGoNext(prevented, context) : prevented;
}

export function brnEnter<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	repeat: boolean,
	target: Target<I, A>,
): Draft<I, A, C, T> {
	const active = brnQuestionnaireActiveEntry(draft.data, context);
	if (active === null || target.kind !== 'answer') return draft;
	const answer = brnQuestionnaireItemAnswers(draft.data, active).find((entry) => entry.answer === target.answer);
	if (answer === undefined) return draft;
	const prevented = brnDraftPrevent(draft);
	return !repeat && brnQuestionnaireAnswerFilled(draft.data, answer) ? brnConfirm(prevented, context) : prevented;
}

export function brnConfirmKey<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	repeat: boolean,
): Draft<I, A, C, T> {
	if (brnQuestionnaireActiveEntry(draft.data, context) === null) return draft;
	const prevented = brnDraftPrevent(draft);
	return repeat ? prevented : brnConfirm(prevented, context);
}

export function brnShortcut<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	shortcut: string,
	repeat: boolean,
	target: Target<I, A>,
): Draft<I, A, C, T> {
	const active = brnQuestionnaireActiveEntry(draft.data, context);
	if (active === null || context.shortcuts === null || textEntry(target)) return draft;
	const answer = brnQuestionnaireItemAnswers(draft.data, active).find(
		(entry) => brnQuestionnaireShortcut(draft.data, context, entry) === shortcut,
	);
	if (answer === undefined) return draft;
	const prevented = brnDraftPrevent(draft);
	return repeat ? prevented : activate(prevented, answer);
}
