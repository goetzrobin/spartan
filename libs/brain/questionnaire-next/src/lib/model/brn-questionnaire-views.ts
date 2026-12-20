import { brnQuestionnaireDefinitionShortcuts } from './brn-questionnaire-collection';
import { brnQuestionnaireHasValue, brnQuestionnaireShortcutKeys } from './brn-questionnaire-keys';
import type {
	BrnQuestionnaireAnswerEntry,
	BrnQuestionnaireContext,
	BrnQuestionnaireData,
	BrnQuestionnaireItemEntry,
	BrnQuestionnaireItemStatus,
	BrnQuestionnaireState,
	BrnQuestionnaireValue,
} from './brn-questionnaire-model';

type Data<I, A, C, T> = BrnQuestionnaireData<I, A, C, T>;
type ItemEntry<I, A, C, T> = BrnQuestionnaireItemEntry<I, A, C, T>;
type AnswerEntry<I, A> = BrnQuestionnaireAnswerEntry<I, A>;

const EMPTY: Data<never, never, never, never> = {
	inputs: { kind: 'pending' },
	active: null,
	focus: null,
	items: [],
	answers: [],
	warned: [],
	render: { kind: 'idle' },
};

export function brnQuestionnaireData<I, A, C, T>(state: BrnQuestionnaireState<I, A, C, T>): Data<I, A, C, T> {
	switch (state.kind) {
		case 'mounting':
		case 'ready': {
			return state;
		}
		case 'destroyed': {
			return EMPTY;
		}
	}
}

export function brnQuestionnaireLogicalNames<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
): readonly string[] {
	if (context.definitions !== null) {
		return context.definitions
			.filter((definition) => definition.disabled !== true)
			.map((definition) => definition.name);
	}
	return data.items.filter((entry) => !entry.facts.disabled).map((entry) => entry.facts.name);
}

export function brnQuestionnaireIndex<I, A, C, T>(data: Data<I, A, C, T>, context: BrnQuestionnaireContext): number {
	return data.active === null ? -1 : brnQuestionnaireLogicalNames(data, context).indexOf(data.active);
}

export function brnQuestionnaireEntryByName<I, A, C, T>(
	data: Data<I, A, C, T>,
	name: string | null,
): ItemEntry<I, A, C, T> | null {
	return data.items.find((entry) => !entry.facts.disabled && entry.facts.name === name) ?? null;
}

export function brnQuestionnaireActiveEntry<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
): ItemEntry<I, A, C, T> | null {
	return brnQuestionnaireIndex(data, context) < 0 ? null : brnQuestionnaireEntryByName(data, data.active);
}

export interface BrnQuestionnairePosition {
	readonly total: number;
	readonly current: number;
	readonly first: boolean;
	readonly last: boolean;
}

export function brnQuestionnairePosition<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
): BrnQuestionnairePosition {
	const total = brnQuestionnaireLogicalNames(data, context).length;
	const index = brnQuestionnaireIndex(data, context);
	return {
		total,
		current: index < 0 ? 0 : index + 1,
		first: total > 0 && index === 0,
		last: total > 0 && index === total - 1,
	};
}

export function brnQuestionnaireItemDisabled<I, A, C, T>(entry: ItemEntry<I, A, C, T>): boolean {
	return entry.facts.disabled || entry.formDisabled;
}

export function brnQuestionnaireAnswerDisabled<I, A, C, T>(data: Data<I, A, C, T>, answer: AnswerEntry<I, A>): boolean {
	const owner = data.items.find((entry) => entry.item === answer.item);
	return answer.facts.ownDisabled || (owner !== undefined && brnQuestionnaireItemDisabled(owner));
}

export function brnQuestionnaireItemAnswers<I, A, C, T>(
	data: Data<I, A, C, T>,
	entry: ItemEntry<I, A, C, T>,
): readonly AnswerEntry<I, A>[] {
	if (brnQuestionnaireItemDisabled(entry)) return [];
	return data.answers.filter(
		(answer) => answer.item === entry.item && answer.control !== null && !answer.facts.ownDisabled,
	);
}

export function brnQuestionnaireStatus<I, A, C, T>(
	data: Data<I, A, C, T>,
	entry: ItemEntry<I, A, C, T>,
): BrnQuestionnaireItemStatus {
	if (entry.skipped) return 'skipped';
	const answered = brnQuestionnaireItemAnswers(data, entry).some((answer) => entry.selected.includes(answer.answer));
	return answered ? 'answered' : 'unanswered';
}

function intentionallySkipped<I, A, C, T>(data: Data<I, A, C, T>, entry: ItemEntry<I, A, C, T>): boolean {
	return brnQuestionnaireStatus(data, entry) === 'skipped' && !entry.facts.required;
}

export function brnQuestionnaireValid<I, A, C, T>(data: Data<I, A, C, T>, entry: ItemEntry<I, A, C, T>): boolean {
	return (
		brnQuestionnaireItemDisabled(entry) ||
		intentionallySkipped(data, entry) ||
		(!entry.facts.externallyInvalid && brnQuestionnaireStatus(data, entry) === 'answered')
	);
}

export function brnQuestionnaireInvalid<I, A, C, T>(data: Data<I, A, C, T>, entry: ItemEntry<I, A, C, T>): boolean {
	return (
		!brnQuestionnaireItemDisabled(entry) &&
		!intentionallySkipped(data, entry) &&
		(entry.facts.externallyInvalid || (entry.attempted && !brnQuestionnaireValid(data, entry)))
	);
}

export function brnQuestionnaireChecked<I, A, C, T>(data: Data<I, A, C, T>, answer: AnswerEntry<I, A>): boolean {
	const owner = data.items.find((entry) => entry.item === answer.item);
	if (owner === undefined) return false;
	if (answer.facts.kind === 'choice' && answer.facts.controlled !== null) {
		return owner.skipped ? false : answer.facts.controlled;
	}
	return owner.selected.includes(answer.answer);
}

export function brnQuestionnaireInputFilled<I, A>(answer: AnswerEntry<I, A>): boolean {
	if (answer.facts.kind === 'input' && answer.facts.controlled !== null) {
		return brnQuestionnaireHasValue(answer.facts.controlled);
	}
	return brnQuestionnaireHasValue(answer.text);
}

export function brnQuestionnaireAnswerFilled<I, A, C, T>(data: Data<I, A, C, T>, answer: AnswerEntry<I, A>): boolean {
	switch (answer.facts.kind) {
		case 'choice': {
			return brnQuestionnaireChecked(data, answer);
		}
		case 'input': {
			return brnQuestionnaireChecked(data, answer) && brnQuestionnaireHasValue(answer.text);
		}
	}
}

export function brnQuestionnaireShortcut<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
	answer: AnswerEntry<I, A>,
): string | null {
	const owner = data.items.find((entry) => entry.item === answer.item);
	if (owner === undefined || answer.facts.kind !== 'choice') return null;
	const definition = context.definitions?.find((candidate) => candidate.name === owner.facts.name);
	const defined = brnQuestionnaireDefinitionShortcuts(definition, context.shortcuts);
	if (defined.length > 0) {
		const value = answer.facts.value;
		return defined.find(([choice]) => choice === value)?.[1] ?? null;
	}
	if (context.definitions !== null && !context.shortcutsWithoutChoices) return null;
	const keys = brnQuestionnaireShortcutKeys(context.shortcuts);
	const choices = brnQuestionnaireItemAnswers(data, owner).filter((entry) => entry.facts.kind === 'choice');
	const index = choices.findIndex((entry) => entry.answer === answer.answer);
	return index < 0 ? null : (keys[index] ?? null);
}

export function brnQuestionnaireControlValue<I, A, C, T>(
	data: Data<I, A, C, T>,
	entry: ItemEntry<I, A, C, T>,
): BrnQuestionnaireValue {
	if (entry.skipped) return entry.facts.multiple ? [] : '';
	const values = brnQuestionnaireItemAnswers(data, entry)
		.filter((answer) => entry.selected.includes(answer.answer))
		.map((answer) => (answer.facts.kind === 'choice' ? answer.facts.value : answer.text.trim()))
		.filter((value) => value.length > 0);
	return entry.facts.multiple ? values : (values[0] ?? '');
}

export function brnQuestionnaireActiveRequired<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
): boolean | null {
	if (brnQuestionnaireIndex(data, context) < 0) return null;
	const definition = context.definitions?.find((candidate) => candidate.name === data.active);
	if (definition !== undefined) return definition.required === true;
	return brnQuestionnaireActiveEntry(data, context)?.facts.required ?? false;
}

export function brnQuestionnaireActiveStatus<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
): BrnQuestionnaireItemStatus | null {
	if (brnQuestionnaireIndex(data, context) < 0) return null;
	const entry = brnQuestionnaireActiveEntry(data, context);
	if (entry !== null) return brnQuestionnaireStatus(data, entry);
	return data.active === null ? null : 'unanswered';
}

export function brnQuestionnaireItemActive<I, A, C, T>(data: Data<I, A, C, T>, entry: ItemEntry<I, A, C, T>): boolean {
	return !entry.facts.disabled && data.active === entry.facts.name;
}

export function brnQuestionnaireCanAdvance<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
	entry: ItemEntry<I, A, C, T>,
): boolean {
	return !brnQuestionnairePosition(data, context).last && brnQuestionnaireStatus(data, entry) !== 'unanswered';
}

export function brnQuestionnaireChoiceName<I, A, C, T>(entry: ItemEntry<I, A, C, T>): string | null {
	return entry.skipped ? null : entry.facts.name;
}

export function brnQuestionnaireChoiceRequired<I, A, C, T>(
	data: Data<I, A, C, T>,
	entry: ItemEntry<I, A, C, T>,
): boolean {
	if (!entry.facts.required || entry.facts.multiple) return false;
	return !brnQuestionnaireItemAnswers(data, entry).some((answer) => answer.facts.kind === 'input');
}

export interface BrnQuestionnaireButtons {
	readonly previous: boolean;
	readonly next: boolean;
	readonly skip: boolean;
	readonly submit: boolean;
}

export function brnQuestionnaireButtons<I, A, C, T>(
	data: Data<I, A, C, T>,
	context: BrnQuestionnaireContext,
): BrnQuestionnaireButtons {
	const position = brnQuestionnairePosition(data, context);
	return {
		previous: position.total > 1 && !position.first,
		next: position.total > 1 && !position.last,
		skip: brnQuestionnaireActiveRequired(data, context) === false,
		submit: position.total > 0 && position.last,
	};
}
