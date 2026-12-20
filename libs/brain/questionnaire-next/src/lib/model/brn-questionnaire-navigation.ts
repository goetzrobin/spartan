import { brnQuestionnaireInitialItem } from './brn-questionnaire-collection';
import {
	brnDraftCommand,
	brnDraftData,
	brnDraftEntry,
	brnDraftPatchItem,
	type BrnQuestionnaireDraft,
} from './brn-questionnaire-draft';
import { brnResetItem, brnSkipItem } from './brn-questionnaire-item-steps';
import type {
	BrnQuestionnaireContext,
	BrnQuestionnaireFocusTarget,
	BrnQuestionnaireItemEntry,
} from './brn-questionnaire-model';
import {
	brnQuestionnaireActiveEntry,
	brnQuestionnaireAnswerFilled,
	brnQuestionnaireIndex,
	brnQuestionnaireItemAnswers,
	brnQuestionnaireLogicalNames,
	brnQuestionnairePosition,
	brnQuestionnaireValid,
} from './brn-questionnaire-views';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;
type ItemEntry<I, A, C, T> = BrnQuestionnaireItemEntry<I, A, C, T>;

export function brnSetItem<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	name: string,
	target: BrnQuestionnaireFocusTarget,
): Draft<I, A, C, T> {
	if (name === draft.data.active) return draft;
	const moved = brnDraftData(draft, { ...draft.data, active: name, focus: { name, target } });
	return brnDraftCommand(moved, { type: 'report-item', name });
}

export function brnActivateInitial<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	name: string,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	if (draft.data.active !== null || context.initialNavigation) return brnSetItem(draft, name, 'item');
	return brnDraftData(draft, { ...draft.data, active: name });
}

export function brnFocusInvalid<I, A, C, T>(draft: Draft<I, A, C, T>, entry: ItemEntry<I, A, C, T>): Draft<I, A, C, T> {
	const answers = brnQuestionnaireItemAnswers(draft.data, entry);
	const typed = answers.find(
		(answer) => answer.facts.kind === 'input' && brnQuestionnaireAnswerFilled(draft.data, answer),
	);
	const target = typed ?? answers[0];
	return target === undefined
		? brnDraftCommand(draft, { type: 'focus-item', item: entry.item })
		: brnDraftCommand(draft, { type: 'focus-answer', answer: target.answer });
}

export function brnValidate<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	context: BrnQuestionnaireContext,
): { readonly draft: Draft<I, A, C, T>; readonly valid: boolean } {
	const attempted = brnDraftPatchItem(draft, item, (current) => ({ ...current, attempted: true }));
	const entry = brnDraftEntry(attempted, item);
	if (entry === null) return { draft: attempted, valid: true };
	if (!brnQuestionnaireValid(attempted.data, entry)) return { draft: attempted, valid: false };
	if (!context.nativeValidation) return { draft: attempted, valid: true };
	const broken = brnQuestionnaireItemAnswers(attempted.data, entry).find(
		(answer) => !answer.nativeValid && brnQuestionnaireAnswerFilled(attempted.data, answer),
	);
	if (broken === undefined) return { draft: attempted, valid: true };
	return {
		draft: brnDraftCommand(attempted, { type: 'report-validity', answer: broken.answer }),
		valid: false,
	};
}

function neighbour<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	offset: number,
): string | null {
	const names = brnQuestionnaireLogicalNames(draft.data, context);
	return names[brnQuestionnaireIndex(draft.data, context) + offset] ?? null;
}

export function brnGoPrevious<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	if (brnQuestionnaireIndex(draft.data, context) <= 0) return draft;
	const previous = neighbour(draft, context, -1);
	return previous === null ? draft : brnSetItem(draft, previous, 'item');
}

function validatedActive<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): { readonly draft: Draft<I, A, C, T>; readonly valid: boolean } | null {
	const active = brnQuestionnaireActiveEntry(draft.data, context);
	if (active === null) return null;
	const checked = brnValidate(draft, active.item, context);
	if (checked.valid) return checked;
	const entry = brnDraftEntry(checked.draft, active.item) ?? active;
	return { draft: brnFocusInvalid(checked.draft, entry), valid: false };
}

export function brnGoNext<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const position = brnQuestionnairePosition(draft.data, context);
	if (brnQuestionnaireActiveEntry(draft.data, context) === null || position.current >= position.total) return draft;
	const checked = validatedActive(draft, context);
	if (!checked?.valid) return checked?.draft ?? draft;
	const next = neighbour(checked.draft, context, 1);
	return next === null ? checked.draft : brnSetItem(checked.draft, next, 'item');
}

export function brnConfirm<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const checked = validatedActive(draft, context);
	if (!checked?.valid) return checked?.draft ?? draft;
	if (brnQuestionnairePosition(checked.draft.data, context).last) {
		return brnDraftCommand(checked.draft, { type: 'submit-form' });
	}
	const next = neighbour(checked.draft, context, 1);
	return next === null ? checked.draft : brnSetItem(checked.draft, next, 'item');
}

export function brnSkip<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const active = brnQuestionnaireActiveEntry(draft.data, context);
	if (active === null || active.facts.required) return draft;
	const skipped = brnSkipItem(draft, active.item);
	if (!brnQuestionnairePosition(skipped.data, context).last) {
		const next = neighbour(skipped, context, 1);
		return next === null ? skipped : brnSetItem(skipped, next, 'item');
	}
	return brnDraftCommand(skipped, { type: 'submit-form' });
}

function ordered<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): readonly ItemEntry<I, A, C, T>[] {
	const enabled = draft.data.items.filter((entry) => !entry.facts.disabled);
	if (context.definitions === null) return enabled;
	return brnQuestionnaireLogicalNames(draft.data, context).flatMap((name) =>
		enabled.filter((entry) => entry.facts.name === name),
	);
}

export function brnSubmitted<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	let checked = draft;
	for (const entry of ordered(draft, context)) {
		const result = brnValidate(checked, entry.item, context);
		checked = result.draft;
		if (result.valid) continue;
		const prevented = { ...checked, prevent: true, handled: true };
		if (entry.facts.name !== draft.data.active) return brnSetItem(prevented, entry.facts.name, 'invalid');
		return brnFocusInvalid(prevented, brnDraftEntry(prevented, entry.item) ?? entry);
	}
	return checked;
}

export function brnReset<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	if (draft.data.items.length === 0) return draft;
	const cleared = draft.data.items.reduce((next, entry) => brnResetItem(next, entry.item), draft);
	const enabled = cleared.data.items.filter((entry) => !entry.facts.disabled);
	const name =
		context.definitions === null
			? (enabled.find((entry) => entry.facts.name === context.defaultItem) ?? enabled[0])?.facts.name
			: brnQuestionnaireInitialItem(context.definitions, context.defaultItem);
	return name === undefined || name === null ? { ...cleared, handled: true } : brnSetItem(cleared, name, 'item');
}
