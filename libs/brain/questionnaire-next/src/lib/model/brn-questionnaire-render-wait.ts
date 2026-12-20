import { brnDraftCommand, brnDraftData, type BrnQuestionnaireDraft } from './brn-questionnaire-draft';
import type { BrnQuestionnaireContext, BrnQuestionnaireData } from './brn-questionnaire-model';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

function warningsApply<I, A, C, T>(data: BrnQuestionnaireData<I, A, C, T>, context: BrnQuestionnaireContext): boolean {
	return context.definitions !== null || data.warned.length > 0;
}

export function brnQuestionnaireAwaitsRender<I, A, C, T>(data: BrnQuestionnaireData<I, A, C, T>): boolean {
	return data.warnings.kind === 'due' || data.restore.length > 0;
}

export function brnWarningsDue<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	if (draft.data.warnings.kind !== 'checked' || !warningsApply(draft.data, context)) return draft;
	return brnDraftData(draft, { ...draft.data, warnings: { kind: 'due' } });
}

export function brnWarningsDueAfterChange<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	return draft.handled ? brnWarningsDue(draft, context) : draft;
}

export function brnRendered<I, A, C, T>(draft: Draft<I, A, C, T>): Draft<I, A, C, T> {
	const data = draft.data;
	const restored = data.restore.reduce((next, answer) => {
		const entry = data.answers.find((candidate) => candidate.answer === answer);
		if (entry?.facts.kind !== 'input' || entry.facts.controlled === null) return next;
		return brnDraftCommand(next, { type: 'write-input', answer, text: entry.facts.controlled });
	}, draft);
	if (!brnQuestionnaireAwaitsRender(data)) return restored;
	const warnings = data.warnings.kind === 'due' ? { kind: 'rendered' as const } : data.warnings;
	return brnDraftData(restored, { ...restored.data, warnings, restore: [] });
}
