import {
	brnQuestionnaireDefinitionWarnings,
	brnQuestionnaireRegistrationWarnings,
} from './brn-questionnaire-collection';
import {
	brnDraftCommand,
	brnDraftData,
	brnDraftPatchItem,
	type BrnQuestionnaireDraft,
} from './brn-questionnaire-draft';
import type { BrnQuestionnaireContext, BrnQuestionnaireEvent, BrnQuestionnaireState } from './brn-questionnaire-model';
import { brnFocusInvalid, brnSetItem } from './brn-questionnaire-navigation';
import { brnQuestionnaireIndex, brnQuestionnaireLogicalNames, brnQuestionnaireStatus } from './brn-questionnaire-views';

type Draft<I, A, C, T> = BrnQuestionnaireDraft<I, A, C, T>;
type Live<I, A, C, T> = Exclude<BrnQuestionnaireState<I, A, C, T>, { readonly kind: 'destroyed' }>;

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
	if (focus === null) return draft;
	if (focus.name !== draft.data.active) return draft;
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

function settleInputs<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	kind: Live<I, A, C, T>['kind'],
): Draft<I, A, C, T> {
	switch (draft.data.inputs.kind) {
		case 'pending': {
			return settleStatus(draft);
		}
		case 'seen': {
			return settleStatus(settleFocus(kind === 'ready' ? settleActive(draft, context) : draft));
		}
	}
}

function awaitRender<I, A, C, T>(
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	event: BrnQuestionnaireEvent<I, A, C, T>['type'],
): Draft<I, A, C, T> {
	const due = context.definitions !== null || draft.data.warned.length > 0;
	const changed = draft.handled || event === 'inputs-changed';
	return due && changed ? brnDraftCommand(draft, { type: 'await-render' }) : draft;
}

export function brnQuestionnaireSettle<I, A, C, T>(
	kind: Live<I, A, C, T>['kind'],
	draft: Draft<I, A, C, T>,
	context: BrnQuestionnaireContext,
	event: BrnQuestionnaireEvent<I, A, C, T>['type'],
): Draft<I, A, C, T> {
	const settled = settleInputs(draft, context, kind);
	switch (kind) {
		case 'mounting': {
			return settled;
		}
		case 'ready': {
			return event === 'rendered' ? settleWarnings(settled, context) : awaitRender(settled, context, event);
		}
	}
}
