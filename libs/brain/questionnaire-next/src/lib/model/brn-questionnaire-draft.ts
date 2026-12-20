import { brnQuestionnaireHasValue } from './brn-questionnaire-keys';
import type {
	BrnQuestionnaireAnswerEntry,
	BrnQuestionnaireCommand,
	BrnQuestionnaireData,
	BrnQuestionnaireItemEntry,
	BrnQuestionnaireValue,
} from './brn-questionnaire-model';
import { brnQuestionnaireControlValue } from './brn-questionnaire-views';

export interface BrnQuestionnaireDraft<I, A, C, T> {
	readonly data: BrnQuestionnaireData<I, A, C, T>;
	readonly commands: readonly BrnQuestionnaireCommand<I, A, C, T>[];
	readonly prevent: boolean;
	readonly handled: boolean;
}

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;
type ItemEntry<I, A, C, T> = BrnQuestionnaireItemEntry<I, A, C, T>;

export function brnQuestionnaireDraft<I, A, C, T>(data: BrnQuestionnaireData<I, A, C, T>): Draft<I, A, C, T> {
	return { data, commands: [], prevent: false, handled: false };
}

export function brnDraftCommand<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	...commands: readonly BrnQuestionnaireCommand<I, A, C, T>[]
): Draft<I, A, C, T> {
	return { ...draft, commands: [...draft.commands, ...commands], handled: true };
}

export function brnDraftData<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	data: BrnQuestionnaireData<I, A, C, T>,
): Draft<I, A, C, T> {
	return { ...draft, data, handled: true };
}

export function brnDraftPrevent<I, A, C, T>(draft: Draft<I, A, C, T>): Draft<I, A, C, T> {
	return { ...draft, prevent: true, handled: true };
}

export function brnDraftEntry<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): ItemEntry<I, A, C, T> | null {
	return draft.data.items.find((entry) => entry.item === item) ?? null;
}

export function brnDraftPatchItem<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	patch: (entry: ItemEntry<I, A, C, T>) => ItemEntry<I, A, C, T>,
): Draft<I, A, C, T> {
	const items = draft.data.items.map((entry) => (entry.item === item ? patch(entry) : entry));
	return brnDraftData(draft, { ...draft.data, items });
}

export function brnDraftPatchAnswer<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	answer: A,
	patch: (entry: BrnQuestionnaireAnswerEntry<I, A>) => BrnQuestionnaireAnswerEntry<I, A>,
): Draft<I, A, C, T> {
	const answers = draft.data.answers.map((entry) => (entry.answer === answer ? patch(entry) : entry));
	return brnDraftData(draft, { ...draft.data, answers });
}

export function brnSelect<I, A, C, T>(entry: ItemEntry<I, A, C, T>, answer: A, selected: boolean): readonly A[] {
	if (!selected) return entry.selected.filter((candidate) => candidate !== answer);
	if (!entry.facts.multiple) return [answer];
	return entry.selected.includes(answer) ? entry.selected : [...entry.selected, answer];
}

export function brnDraftSyncSelection<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	answer: A,
	selected: boolean,
): Draft<I, A, C, T> {
	return brnDraftPatchItem(draft, item, (entry) => ({
		...entry,
		skipped: selected ? false : entry.skipped,
		selected: brnSelect(entry, answer, selected),
	}));
}

export function brnDraftSyncChoices<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): Draft<I, A, C, T> {
	const answers = draft.data.answers.filter((entry) => entry.item === item).map((entry) => entry.answer);
	return answers.length === 0 ? draft : brnDraftCommand(draft, { type: 'sync-answers', answers });
}

export function brnDraftEmitValue<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry?.change === null || entry?.change === undefined) return draft;
	return brnDraftCommand(draft, {
		type: 'emit-value',
		change: entry.change,
		value: brnQuestionnaireControlValue(draft.data, entry),
	});
}

export function brnDraftInteract<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	answer: A,
	selected: boolean,
): Draft<I, A, C, T> {
	const patched = brnDraftPatchItem(draft, item, (entry) => ({
		...entry,
		written: { kind: 'none' },
		skipped: false,
		selected: brnSelect(entry, answer, selected),
	}));
	return brnDraftEmitValue(brnDraftSyncChoices(patched, item), item);
}

export function brnNormalizeValue(value: BrnQuestionnaireValue | null, multiple: boolean): BrnQuestionnaireValue {
	if (multiple) {
		if (value !== null && typeof value !== 'string') return value;
		return value !== null && brnQuestionnaireHasValue(value) ? [value] : [];
	}
	if (value === null) return '';
	return typeof value === 'string' ? value : (value[0] ?? '');
}
