import {
	brnDraftCommand,
	brnDraftData,
	brnDraftEmitValue,
	brnDraftEntry,
	brnDraftInteract,
	brnDraftPatchAnswer,
	brnDraftPatchItem,
	brnDraftSyncChoices,
	brnDraftSyncSelection,
	brnNormalizeValue,
	brnSelect,
	type BrnQuestionnaireDraft,
} from './brn-questionnaire-draft';
import { brnQuestionnaireHasValue } from './brn-questionnaire-keys';
import type {
	BrnQuestionnaireAnswerEntry,
	BrnQuestionnaireAnswerFacts,
	BrnQuestionnaireItemFacts,
	BrnQuestionnaireValue,
} from './brn-questionnaire-model';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

function insertAt<Entry>(list: readonly Entry[], index: number, entry: Entry): readonly Entry[] {
	const at = Math.max(0, Math.min(index, list.length));
	return [...list.slice(0, at), entry, ...list.slice(at)];
}

export function brnItemAdded<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	index: number,
	facts: BrnQuestionnaireItemFacts,
): Draft<I, A, C, T> {
	if (brnDraftEntry(draft, item) !== null) return draft;
	const others = draft.data.items.filter((entry) => entry.facts.name !== facts.name);
	const entry = {
		item,
		facts,
		formDisabled: false,
		selected: [],
		defaults: [],
		skipped: false,
		attempted: false,
		written: { kind: 'none' },
		change: null,
		touch: null,
		reported: null,
	} as const;
	return brnDraftData(draft, { ...draft.data, items: insertAt(others, index, entry) });
}

export function brnItemRemoved<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): Draft<I, A, C, T> {
	if (brnDraftEntry(draft, item) === null) return draft;
	return brnDraftData(draft, {
		...draft.data,
		items: draft.data.items.filter((entry) => entry.item !== item),
		answers: draft.data.answers.filter((entry) => entry.item !== item),
	});
}

export function brnItemFactsChanged<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	facts: BrnQuestionnaireItemFacts,
): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry === null) return draft;
	const collapsed =
		!facts.multiple && entry.selected.length > 1
			? draft.data.answers
					.filter((answer) => entry.selected.includes(answer.answer))
					.slice(0, 1)
					.map((a) => a.answer)
			: entry.selected;
	const patched = brnDraftPatchItem(draft, item, (current) => ({ ...current, facts, selected: collapsed }));
	return brnApplyWritten(brnDraftSyncChoices(patched, item), item);
}

export function brnApplyWritten<I, A, C, T>(draft: Draft<I, A, C, T>, item: I): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry === null || entry.written.kind === 'none') return draft;
	return brnApplyValue(draft, item, entry.written.value);
}

function applyAnswer<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	answer: BrnQuestionnaireAnswerEntry<I, A>,
	value: BrnQuestionnaireValue,
	choiceMatch: boolean,
): Draft<I, A, C, T> {
	if (answer.facts.kind === 'choice') {
		const own = answer.facts.value;
		const selected = typeof value === 'string' ? value === own : value.includes(own);
		return brnDraftSyncSelection(draft, item, answer.answer, selected);
	}
	const text = typeof value !== 'string' || choiceMatch || !brnQuestionnaireHasValue(value) ? '' : value;
	const typed = brnDraftPatchAnswer(draft, answer.answer, (entry) => ({ ...entry, text }));
	const written = brnDraftCommand(typed, { type: 'write-input', answer: answer.answer, text });
	return brnDraftSyncSelection(written, item, answer.answer, brnQuestionnaireHasValue(text));
}

function brnApplyValue<I, A, C, T>(draft: Draft<I, A, C, T>, item: I, value: BrnQuestionnaireValue): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry === null) return draft;
	const answers = draft.data.answers.filter(
		(answer) => answer.item === item && answer.control && !answer.facts.ownDisabled && !entry.formDisabled,
	);
	const scalar = typeof value === 'string' ? value : (value[0] ?? '');
	const choiceMatch = answers.some((answer) => answer.facts.kind === 'choice' && answer.facts.value === scalar);
	const applied = answers.reduce(
		(next, answer) => applyAnswer(next, item, answer, entry.facts.multiple ? value : scalar, choiceMatch),
		draft,
	);
	return brnDraftSyncChoices(applied, item);
}

export function brnValueWritten<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	value: BrnQuestionnaireValue | null,
): Draft<I, A, C, T> {
	const entry = brnDraftEntry(draft, item);
	if (entry === null) return draft;
	const normalized = brnNormalizeValue(value, entry.facts.multiple);
	const stored = brnDraftPatchItem(draft, item, (current) => ({
		...current,
		written: { kind: 'value', value: normalized },
	}));
	return brnApplyValue(stored, item, normalized);
}

function defaultSelected(facts: BrnQuestionnaireAnswerFacts): boolean {
	return facts.kind === 'choice' ? facts.defaultChecked : brnQuestionnaireHasValue(facts.defaultValue);
}

export function brnAnswerAdded<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	event: {
		readonly answer: A;
		readonly item: I;
		readonly index: number;
		readonly facts: BrnQuestionnaireAnswerFacts;
		readonly text: string;
	},
): Draft<I, A, C, T> {
	const owner = brnDraftEntry(draft, event.item);
	if (owner === null || draft.data.answers.some((entry) => entry.answer === event.answer)) return draft;
	const entry = {
		answer: event.answer,
		item: event.item,
		facts: event.facts,
		text: event.text,
		nativeValid: true,
		control: event.facts.kind === 'input',
	};
	const siblings = draft.data.answers.filter((answer) => answer.item === event.item);
	const before = siblings[event.index];
	const at = before === undefined ? draft.data.answers.length : draft.data.answers.indexOf(before);
	const added = brnDraftData(draft, { ...draft.data, answers: insertAt(draft.data.answers, at, entry) });
	const withDefault = defaultSelected(event.facts)
		? brnDraftPatchItem(added, event.item, (current) => ({
				...current,
				defaults: [...current.defaults, event.answer],
				selected:
					current.facts.multiple || current.selected.length === 0
						? brnSelect({ ...current, facts: { ...current.facts, multiple: true } }, event.answer, true)
						: current.selected,
			}))
		: added;
	return brnApplyWritten(brnControlled(withDefault, entry), event.item);
}

function brnControlled<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	entry: BrnQuestionnaireAnswerEntry<I, A>,
): Draft<I, A, C, T> {
	switch (entry.facts.kind) {
		case 'choice': {
			const controlled = entry.facts.controlled;
			if (controlled === null) return brnDraftSyncChoices(draft, entry.item);
			return brnDraftSyncChoices(brnDraftSyncSelection(draft, entry.item, entry.answer, controlled), entry.item);
		}
		case 'input': {
			const controlled = entry.facts.controlled;
			if (controlled === null) return draft;
			const typed = brnDraftPatchAnswer(draft, entry.answer, (current) => ({ ...current, text: controlled }));
			const written = brnDraftCommand(typed, { type: 'write-input', answer: entry.answer, text: controlled });
			return brnDraftSyncSelection(written, entry.item, entry.answer, brnQuestionnaireHasValue(controlled));
		}
	}
}

export function brnAnswerRemoved<I, A, C, T>(draft: Draft<I, A, C, T>, answer: A): Draft<I, A, C, T> {
	const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
	if (entry === undefined) return draft;
	const removed = brnDraftData(draft, {
		...draft.data,
		answers: draft.data.answers.filter((candidate) => candidate.answer !== answer),
	});
	return brnDraftPatchItem(removed, entry.item, (current) => ({
		...current,
		selected: current.selected.filter((candidate) => candidate !== answer),
		defaults: current.defaults.filter((candidate) => candidate !== answer),
	}));
}

export function brnControlChanged<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	answer: A,
	control: boolean,
): Draft<I, A, C, T> {
	const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
	if (entry === undefined || entry.control === control) return draft;
	const patched = brnDraftPatchAnswer(draft, answer, (current) => ({ ...current, control }));
	return brnApplyWritten(brnDraftSyncChoices(patched, entry.item), entry.item);
}

export function brnAnswerFactsChanged<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	answer: A,
	facts: BrnQuestionnaireAnswerFacts,
): Draft<I, A, C, T> {
	const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
	if (entry === undefined) return draft;
	const was = defaultSelected(entry.facts);
	const now = defaultSelected(facts);
	const patched = brnDraftPatchAnswer(draft, answer, (current) => ({ ...current, facts }));
	const defaults =
		was === now
			? patched
			: brnDraftPatchItem(patched, entry.item, (current) => ({
					...current,
					defaults: now ? [...current.defaults, answer] : current.defaults.filter((candidate) => candidate !== answer),
				}));
	const controlledChanged = JSON.stringify(entry.facts.controlled) !== JSON.stringify(facts.controlled);
	const next = controlledChanged
		? brnControlled(defaults, { ...entry, facts })
		: brnDraftSyncChoices(defaults, entry.item);
	return brnApplyWritten(next, entry.item);
}

export function brnChoiceToggled<I, A, C, T>(draft: Draft<I, A, C, T>, answer: A, checked: boolean): Draft<I, A, C, T> {
	const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
	const owner = entry === undefined ? null : brnDraftEntry(draft, entry.item);
	if (entry === undefined || owner === null || entry.facts.kind !== 'choice') return draft;
	const controlled = entry.facts.controlled;
	if (controlled === null) return brnDraftInteract(draft, entry.item, answer, checked);
	if (owner.skipped && controlled === checked) return brnDraftInteract(draft, entry.item, answer, controlled);
	return brnDraftSyncChoices({ ...draft, handled: true }, entry.item);
}

export function brnInputTyped<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	answer: A,
	text: string,
	nativeValid: boolean,
): Draft<I, A, C, T> {
	const entry = draft.data.answers.find((candidate) => candidate.answer === answer);
	if (entry?.facts.kind !== 'input') return draft;
	const typed = brnDraftPatchAnswer(draft, answer, (current) => ({ ...current, text, nativeValid }));
	if (entry.facts.controlled !== null) return typed;
	return brnDraftInteract(typed, entry.item, answer, text.trim().length > 0);
}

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
