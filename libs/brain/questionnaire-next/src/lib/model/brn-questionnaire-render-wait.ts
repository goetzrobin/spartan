import {
	brnQuestionnaireDefinitionWarnings,
	brnQuestionnaireRegistrationWarnings,
} from './brn-questionnaire-collection';
import { brnDraftCommand, brnDraftData, type BrnQuestionnaireDraft } from './brn-questionnaire-draft';
import type { BrnQuestionnaireContext, BrnQuestionnaireRender } from './brn-questionnaire-model';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

function awaitRender<I, A, C, T>(draft: Draft<I, A, C, T>, check: boolean, restore: readonly A[]): Draft<I, A, C, T> {
	const render = draft.data.render;
	switch (render.kind) {
		case 'idle': {
			const awaiting = brnDraftData(draft, { ...draft.data, render: { kind: 'awaiting', check, restore } });
			return brnDraftCommand(awaiting, { type: 'await-render' });
		}
		case 'awaiting': {
			const merged = [...render.restore, ...restore.filter((answer) => !render.restore.includes(answer))];
			const checks = render.check || check;
			if (checks === render.check && merged.length === render.restore.length) return draft;
			return brnDraftData(draft, { ...draft.data, render: { kind: 'awaiting', check: checks, restore: merged } });
		}
	}
}

function warningsCanChange<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): boolean {
	return context.definitions !== null || draft.data.warned.length > 0;
}

export function brnAwaitCheck<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	return warningsCanChange(draft, context) ? awaitRender(draft, true, []) : draft;
}

export function brnAwaitCheckAfterChange<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	return draft.handled ? brnAwaitCheck(draft, context) : draft;
}

export function brnAwaitRestore<I, A, C, T>(draft: Draft<I, A, C, T>, answer: A): Draft<I, A, C, T> {
	return awaitRender(draft, false, [answer]);
}

function checkWarnings<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const before = draft.data.warned;
	const warned = [
		...new Set([
			...brnQuestionnaireDefinitionWarnings(context),
			...brnQuestionnaireRegistrationWarnings(draft.data, context),
		]),
	];
	const checked = brnDraftData(draft, { ...draft.data, warned });
	return warned
		.filter((warning) => !before.includes(warning))
		.reduce((next, message) => brnDraftCommand(next, { type: 'warn', message }), checked);
}

function restoreInputs<I, A, C, T>(draft: Draft<I, A, C, T>, restore: readonly A[]): Draft<I, A, C, T> {
	return restore.reduce((next, answer) => {
		const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
		if (entry?.facts.kind !== 'input' || entry.facts.controlled === null) return next;
		return brnDraftCommand(next, { type: 'write-input', answer, text: entry.facts.controlled });
	}, draft);
}

export function brnRendered<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const render: BrnQuestionnaireRender<A> = draft.data.render;
	switch (render.kind) {
		case 'idle': {
			return draft;
		}
		case 'awaiting': {
			const idle = brnDraftData(draft, { ...draft.data, render: { kind: 'idle' } });
			const restored = restoreInputs(idle, render.restore);
			return render.check ? checkWarnings(restored, context) : restored;
		}
	}
}
