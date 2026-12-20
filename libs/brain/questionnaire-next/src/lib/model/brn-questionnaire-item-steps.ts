import {
	brnDraftEmitValue,
	brnDraftEntry,
	brnDraftPatchAnswer,
	brnDraftPatchItem,
	brnDraftSyncChoices,
	type BrnQuestionnaireDraft,
} from './brn-questionnaire-draft';
import { brnControlled } from './brn-questionnaire-registration';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

export function brnResetItem<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry === null) return draft;
	const cleared = brnDraftPatchItem(draft, item, (current) => ({
		...current,
		written: { kind: 'none' },
		attempted: false,
		skipped: false,
		selected: current.facts.multiple ? current.defaults : current.defaults.slice(0, 1),
	}));
	const inputs = cleared.data.answers.filter((answer) => answer.item === item);
	const restored = inputs.reduce((next, answer) => {
		if (answer.facts.kind === 'choice') return brnControlled(next, answer);
		const text = answer.facts.controlled ?? answer.facts.defaultValue ?? '';
		const typed = brnDraftPatchAnswer(next, answer.answer, (current) => ({ ...current, text, nativeValid: true }));
		return answer.facts.controlled === null ? typed : brnControlled(typed, answer);
	}, cleared);
	return brnDraftEmitValue(brnDraftSyncChoices(restored, item), item);
}

export function brnSkipItem<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry === null || entry.facts.required) return draft;
	const skipped = brnDraftPatchItem(draft, item, (current) => ({
		...current,
		written: { kind: 'none' },
		selected: [],
		skipped: true,
	}));
	return brnDraftEmitValue(brnDraftSyncChoices(skipped, item), item);
}
