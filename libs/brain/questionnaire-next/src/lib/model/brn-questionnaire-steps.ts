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
	brnItemAdded,
	brnItemFactsChanged,
	brnItemPlaced,
	brnItemRemoved,
	brnValueWritten,
} from './brn-questionnaire-registration';
import { brnQuestionnaireSettle } from './brn-questionnaire-settle';
import { brnQuestionnaireData } from './brn-questionnaire-views';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;

function inputsChanged<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	item: string | null,
	context: BrnQuestionnaireContext,
): Draft<I, A, C, T> {
	if (!draft.data.started) {
		const started = brnDraftData(draft, { ...draft.data, started: true });
		if (item !== null)
			return brnDraftData(started, { ...started.data, active: item, focus: { name: item, target: 'item' } });
		const initial = brnQuestionnaireInitialItem(context.definitions, context.defaultItem);
		return initial === null ? started : brnSetItem(started, initial, 'item');
	}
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
		case 'item-placed': {
			return brnItemPlaced(draft, event.item, event.index);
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
		case 'control-attached': {
			return brnControlChanged(draft, event.answer, event.control);
		}
		case 'control-detached': {
			return brnControlChanged(draft, event.answer, null);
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
			const draft = brnQuestionnaireSettle(
				kind,
				apply(brnQuestionnaireDraft(brnQuestionnaireData(state)), event, context),
				context,
			);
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
