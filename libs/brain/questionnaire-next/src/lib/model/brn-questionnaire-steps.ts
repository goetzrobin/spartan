import { brnQuestionnaireInitialItem } from './brn-questionnaire-collection';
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
	BrnQuestionnaireItemInput,
	BrnQuestionnaireState,
	BrnQuestionnaireUpdate,
} from './brn-questionnaire-model';
import { brnGoNext, brnGoPrevious, brnReset, brnSetItem, brnSkip, brnSubmitted } from './brn-questionnaire-navigation';
import {
	brnAnswerAdded,
	brnAnswerFactsChanged,
	brnAnswerRemoved,
	brnChoiceToggled,
	brnControlChanged,
	brnInputTyped,
	brnInputValidityRead,
	brnItemAdded,
	brnItemFactsChanged,
	brnItemPlaced,
	brnItemRemoved,
	brnValueWritten,
} from './brn-questionnaire-registration';
import { brnAwaitCheck, brnRendered } from './brn-questionnaire-render-wait';
import { brnQuestionnaireSettle } from './brn-questionnaire-settle';
import { brnQuestionnaireData } from './brn-questionnaire-views';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

function inputsChanged<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: BrnQuestionnaireItemInput,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	const marked = brnAwaitCheck(draft, context);
	const seen =
		marked.data.inputs.kind === 'seen' ? marked : brnDraftData(marked, { ...marked.data, inputs: { kind: 'seen' } });
	const name = item.kind === 'set' ? item.name : null;
	if (name !== null) {
		if (name === seen.data.active) return seen;
		return brnDraftData(seen, { ...seen.data, active: name, focus: { name, target: 'item' } });
	}
	if (seen.data.active !== null) return seen;
	const initial = brnQuestionnaireInitialItem(context.definitions, context.defaultItem);
	if (initial === null) return seen;
	return context.initialNavigation
		? brnSetItem(seen, initial, 'item')
		: brnDraftData(seen, { ...seen.data, active: initial });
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

function registered<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	next: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	return next === draft ? next : brnAwaitCheck(next, context);
}

function apply<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	event: BrnQuestionnaireEvent<I, A, C, T>,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	switch (event.type) {
		case 'rendered':
		case 'render-awaited': {
			return brnRendered(draft, context);
		}
		case 'destroyed': {
			return draft;
		}
		case 'inputs-changed': {
			return inputsChanged(draft, event.item, context);
		}
		case 'item-added': {
			return registered(draft, brnItemAdded(draft, event.item, event.index, event.facts), context);
		}
		case 'item-placed': {
			return registered(draft, brnItemPlaced(draft, event.item, event.index), context);
		}
		case 'item-removed': {
			return registered(draft, brnItemRemoved(draft, event.item), context);
		}
		case 'item-facts-changed': {
			return registered(draft, brnItemFactsChanged(draft, event.item, event.facts), context);
		}
		case 'item-focus-left': {
			const touch = brnDraftEntry(draft, event.item)?.touch ?? null;
			return touch === null ? draft : brnDraftCommand(draft, { type: 'emit-touched', touch });
		}
		case 'answer-added': {
			return registered(draft, brnAnswerAdded(draft, event), context);
		}
		case 'answer-removed': {
			return registered(draft, brnAnswerRemoved(draft, event.answer), context);
		}
		case 'control-attached': {
			return registered(draft, brnControlChanged(draft, event.answer, event.control), context);
		}
		case 'control-detached': {
			return registered(draft, brnControlChanged(draft, event.answer, null), context);
		}
		case 'answer-facts-changed': {
			return registered(draft, brnAnswerFactsChanged(draft, event.answer, event.facts), context);
		}
		case 'choice-toggled': {
			return brnChoiceToggled(draft, event.answer, event.checked);
		}
		case 'input-validity-read': {
			return brnInputValidityRead(draft, event.answer, event.nativeValid);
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
			if (state.kind === 'mounting' && event.type === 'render-awaited') {
				return { state, commands: [], result: { decision: 'ignored', prevent: false } };
			}
			if (event.type === 'destroyed') {
				return { state: { kind: 'destroyed' }, commands: [], result: { decision: 'accepted', prevent: false } };
			}
			const kind = event.type === 'rendered' ? 'ready' : state.kind;
			const step = apply(brnQuestionnaireDraft(brnQuestionnaireData(state)), event, context);
			const draft = brnQuestionnaireSettle(kind, step, context);
			const accepted = draft.handled || kind !== state.kind;
			return {
				state: accepted ? { ...draft.data, kind } : state,
				commands: draft.commands.filter(
					(command, index) => draft.commands.indexOf(command) === index && !repeatedSync(draft.commands, index),
				),
				result: { decision: accepted ? 'accepted' : 'ignored', prevent: draft.prevent },
			};
		}
	}
}
