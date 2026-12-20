import {
	brnQuestionnaireDefinitionWarnings,
	brnQuestionnaireRegistrationWarnings,
} from './brn-questionnaire-collection';
import { brnDraftCommand, brnDraftData, type BrnQuestionnaireDraft } from './brn-questionnaire-draft';
import type { BrnQuestionnaireContext } from './brn-questionnaire-model';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

export function brnWarningsDue<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	const warnings = draft.data.warnings;
	if (warnings.kind === 'due' || (context.definitions === null && warnings.warned.length === 0)) return draft;
	return brnDraftData(draft, { ...draft.data, warnings: { kind: 'due', warned: warnings.warned } });
}

export function brnWarningsDueAfterChange<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	return draft.handled ? brnWarningsDue(draft, context) : draft;
}

function checkWarnings<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const before = draft.data.warnings.warned;
	const warned = [
		...new Set([
			...brnQuestionnaireDefinitionWarnings(context),
			...brnQuestionnaireRegistrationWarnings(draft.data, context),
		]),
	];
	const checked = brnDraftData(draft, { ...draft.data, warnings: { kind: 'checked', warned } });
	return warned
		.filter((warning) => !before.includes(warning))
		.reduce((next, message) => brnDraftCommand(next, { type: 'warn', message }), checked);
}

function restoreInputs<I, A, C, T>(draft: Draft<I, A, C, T>): Draft<I, A, C, T> {
	const restored = draft.data.restore.reduce((next, answer) => {
		const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
		if (entry?.facts.kind !== 'input' || entry.facts.controlled === null) return next;
		return brnDraftCommand(next, { type: 'write-input', answer, text: entry.facts.controlled });
	}, draft);
	return draft.data.restore.length === 0 ? restored : brnDraftData(restored, { ...restored.data, restore: [] });
}

export function brnRendered<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	switch (draft.data.render.kind) {
		case 'idle': {
			return draft;
		}
		case 'awaiting': {
			const idle = brnDraftData(draft, { ...draft.data, render: { kind: 'idle' } });
			const restored = restoreInputs(idle);
			switch (restored.data.warnings.kind) {
				case 'checked': {
					return restored;
				}
				case 'due': {
					return checkWarnings(restored, context);
				}
			}
		}
	}
}

export function brnAwaitRender<I, A, C, T>(draft: Draft<I, A, C, T>): Draft<I, A, C, T> {
	const waiting = draft.data.warnings.kind === 'due' || draft.data.restore.length > 0;
	if (draft.data.render.kind === 'awaiting' || !waiting) return draft;
	const awaiting = brnDraftData(draft, { ...draft.data, render: { kind: 'awaiting' } });
	return brnDraftCommand(awaiting, { type: 'await-render' });
}
