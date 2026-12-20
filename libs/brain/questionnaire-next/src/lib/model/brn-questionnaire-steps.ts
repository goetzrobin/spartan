import {
	brnQuestionnaireDefinitionWarnings,
	brnQuestionnaireInitialItem,
	brnQuestionnaireRegistrationWarnings,
} from './brn-questionnaire-collection';
import {
	brnDraftCommand,
	brnDraftData,
	brnDraftEntry,
	brnDraftPatchItem,
	brnQuestionnaireDraft,
	type BrnQuestionnaireDraft,
} from './brn-questionnaire-draft';
import {
	brnConfirmKey,
	brnEnter,
	brnHorizontalArrow,
	brnShortcut,
	brnVerticalArrow,
} from './brn-questionnaire-keyboard';
import type {
	BrnQuestionnaireCommand,
	BrnQuestionnaireContext,
	BrnQuestionnaireData,
	BrnQuestionnaireEvent,
	BrnQuestionnaireState,
	BrnQuestionnaireUpdate,
} from './brn-questionnaire-model';
import {
	brnFocusInvalid,
	brnGoNext,
	brnGoPrevious,
	brnReset,
	brnSetItem,
	brnSkip,
	brnSubmitted,
} from './brn-questionnaire-navigation';
import {
	brnAnswerAdded,
	brnAnswerFactsChanged,
	brnAnswerRemoved,
	brnChoiceToggled,
	brnControlChanged,
	brnInputTyped,
	brnItemAdded,
	brnItemFactsChanged,
	brnItemRemoved,
	brnValueWritten,
} from './brn-questionnaire-registration';
import {
	brnQuestionnaireData,
	brnQuestionnaireIndex,
	brnQuestionnaireLogicalNames,
	brnQuestionnaireStatus,
} from './brn-questionnaire-views';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;
type Live<I, A, C, T> = Exclude<BrnQuestionnaireState<I, A, C, T>, { readonly kind: 'destroyed' }>;

function inputsChanged<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: string | null,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	if (item !== null) {
		if (item === draft.data.active) return draft;
		return brnDraftData(draft, { ...draft.data, active: item, focus: { name: item, target: 'item' } });
	}
	if (draft.data.active !== null) return draft;
	const initial = brnQuestionnaireInitialItem(context.definitions, context.defaultItem);
	return initial === null ? draft : brnSetItem(draft, initial, 'item');
}

function patchEntry<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: I,
	patch: (
		entry: BrnQuestionnaireData<I, A, C, T>['items'][number],
	) => BrnQuestionnaireData<I, A, C, T>['items'][number],
): Draft<I, A, C, T> {
	return brnDraftEntry(draft, item) === null ? draft : brnDraftPatchItem(draft, item, patch);
}

function apply<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	event: BrnQuestionnaireEvent<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	switch (event.type) {
		case 'rendered':
		case 'destroyed': {
			return draft;
		}
		case 'inputs-changed': {
			return inputsChanged(draft, event.item, context);
		}
		case 'item-added': {
			return brnItemAdded(draft, event.item, event.index, event.facts);
		}
		case 'item-removed': {
			return brnItemRemoved(draft, event.item);
		}
		case 'item-facts-changed': {
			return brnItemFactsChanged(draft, event.item, event.facts);
		}
		case 'item-focus-left': {
			const touch = brnDraftEntry(draft, event.item)?.touch ?? null;
			return touch === null ? draft : brnDraftCommand(draft, { type: 'emit-touched', touch });
		}
		case 'answer-added': {
			return brnAnswerAdded(draft, event);
		}
		case 'answer-removed': {
			return brnAnswerRemoved(draft, event.answer);
		}
		case 'control-attached':
		case 'control-detached': {
			return brnControlChanged(draft, event.answer, event.type === 'control-attached');
		}
		case 'answer-facts-changed': {
			return brnAnswerFactsChanged(draft, event.answer, event.facts);
		}
		case 'choice-toggled': {
			return brnChoiceToggled(draft, event.answer, event.checked);
		}
		case 'input-typed': {
			return brnInputTyped(draft, event.answer, event.text, event.nativeValid);
		}
		case 'value-written': {
			return brnValueWritten(draft, event.item, event.value);
		}
		case 'change-registered': {
			return patchEntry(draft, event.item, (entry) => ({ ...entry, change: event.change }));
		}
		case 'touch-registered': {
			return patchEntry(draft, event.item, (entry) => ({ ...entry, touch: event.touch }));
		}
		case 'form-disabled-set': {
			return patchEntry(draft, event.item, (entry) => ({ ...entry, formDisabled: event.disabled }));
		}
		case 'previous-pressed': {
			return brnGoPrevious(draft, context);
		}
		case 'next-pressed': {
			return brnGoNext(draft, context);
		}
		case 'skip-pressed': {
			return brnSkip(draft, context);
		}
		case 'submitted': {
			return brnSubmitted(draft, context);
		}
		case 'reset': {
			return brnReset(draft, context);
		}
		case 'confirm-key-pressed': {
			return brnConfirmKey(draft, context, event.repeat);
		}
		case 'vertical-arrow-pressed': {
			return brnVerticalArrow(draft, context, event.step, event.target);
		}
		case 'horizontal-arrow-pressed': {
			return brnHorizontalArrow(draft, context, event.step, event.repeat, event.target);
		}
		case 'enter-pressed': {
			return brnEnter(draft, context, event.repeat, event.target);
		}
		case 'shortcut-pressed': {
			return brnShortcut(draft, context, event.shortcut, event.repeat, event.target);
		}
	}
}

function recovery<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	index: number,
): string | null {
	const names = brnQuestionnaireLogicalNames(draft.data, context);
	const rendered = names.filter((name) =>
		draft.data.items.some((entry) => !entry.facts.disabled && entry.facts.name === name),
	);
	return rendered.find((name) => names.indexOf(name) >= index) ?? rendered[rendered.length - 1] ?? null;
}

function settleActive<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const names = brnQuestionnaireLogicalNames(draft.data, context);
	const first = names[0];
	if (first === undefined) return draft;
	const index = brnQuestionnaireIndex(draft.data, context);
	if (index < 0) return brnSetItem(draft, first, 'item');
	const rendered = draft.data.items.some((entry) => !entry.facts.disabled && entry.facts.name === draft.data.active);
	if (rendered) return draft;
	const name = recovery(draft, context, index);
	return name === null ? draft : brnSetItem(draft, name, 'item');
}

function settleFocus<I, A, C, T>(draft: Draft<I, A, C, T>): Draft<I, A, C, T> {
	const focus = draft.data.focus;
	if (focus?.name !== draft.data.active || focus === null) return draft;
	const entry = draft.data.items.find((candidate) => !candidate.facts.disabled && candidate.facts.name === focus.name);
	if (entry === undefined) return draft;
	const cleared = brnDraftData(draft, { ...draft.data, focus: null });
	switch (focus.target) {
		case 'item': {
			return brnDraftCommand(cleared, { type: 'focus-item', item: entry.item });
		}
		case 'invalid': {
			return brnFocusInvalid(cleared, entry);
		}
	}
}

function settleStatus<I, A, C, T>(draft: Draft<I, A, C, T>): Draft<I, A, C, T> {
	return draft.data.items.reduce((next, entry) => {
		const status = brnQuestionnaireStatus(next.data, entry);
		if (entry.reported === status) return next;
		const reported = brnDraftPatchItem(next, entry.item, (current) => ({ ...current, reported: status }));
		return brnDraftCommand(reported, { type: 'emit-status', item: entry.item, status });
	}, draft);
}

function settleWarnings<I, A, C, T>(draft: Draft<I, A, C, T>, context: BrnQuestionnaireContext): Draft<I, A, C, T> {
	const warnings = [
		...new Set([
			...brnQuestionnaireDefinitionWarnings(context),
			...brnQuestionnaireRegistrationWarnings(draft.data, context),
		]),
	];
	const fresh = warnings.filter((warning) => !draft.data.warned.includes(warning));
	const same = warnings.length === draft.data.warned.length && fresh.length === 0;
	const stored = same ? draft : brnDraftData(draft, { ...draft.data, warned: warnings });
	return fresh.reduce((next, message) => brnDraftCommand(next, { type: 'warn', message }), stored);
}

function settle<I, A, C, T>(
	kind: Live<I, A, C, T>['kind'],
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	const settled = settleStatus(settleFocus(settleActive(draft, context)));
	switch (kind) {
		case 'mounting': {
			return settled;
		}
		case 'ready': {
			return settleWarnings(settled, context);
		}
	}
}

function repeatedSync<I, A, C, T>(commands: readonly BrnQuestionnaireCommand<I, A, C, T>[], index: number): boolean {
	const command = commands[index];
	if (command?.type !== 'sync-answers') return false;
	return commands.some(
		(other, at) =>
			at > index &&
			other.type === 'sync-answers' &&
			other.answers.length === command.answers.length &&
			other.answers.every((answer, position) => answer === command.answers[position]),
	);
}

export function nextBrnQuestionnaireState<I, A, C, T>(
	state: BrnQuestionnaireState<I, A, C, T>,
	event: BrnQuestionnaireEvent<I, A, C, T>,
	context: BrnQuestionnaireContext,
): BrnQuestionnaireUpdate<I, A, C, T> {
	switch (state.kind) {
		case 'destroyed': {
			return { state, commands: [], result: { decision: 'ignored', prevent: false } };
		}
		case 'mounting':
		case 'ready': {
			if (event.type === 'destroyed') {
				return { state: { kind: 'destroyed' }, commands: [], result: { decision: 'accepted', prevent: false } };
			}
			const kind = event.type === 'rendered' ? 'ready' : state.kind;
			const draft = settle(kind, apply(brnQuestionnaireDraft(brnQuestionnaireData(state)), event, context), context);
			const changed = draft.handled || kind !== state.kind;
			return {
				state: changed ? { ...draft.data, kind } : state,
				commands: draft.commands.filter(
					(command, index) => draft.commands.indexOf(command) === index && !repeatedSync(draft.commands, index),
				),
				result: { decision: changed ? 'accepted' : 'ignored', prevent: draft.prevent },
			};
		}
	}
}
