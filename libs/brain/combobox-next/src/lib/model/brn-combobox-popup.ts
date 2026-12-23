import { BRN_LIST_NO_HIGHLIGHT } from '@spartan-ng/brain/core/pure';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import {
	brnComboboxInputHeld,
	brnComboboxLeftover,
	brnComboboxOpenedQuery,
	brnComboboxReopenedQuery,
	brnComboboxTextAnswered,
	brnComboboxTextLeft,
} from './brn-combobox-closing-text';
import { brnComboboxRestingInputMode } from './brn-combobox-input-mode';
import { BRN_COMBOBOX_LIST_SETTLE, type BrnComboboxSettle, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_NOT_PICKING,
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxOpening,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxLabelOf } from './brn-combobox-query';

function clearedInput<Key, Value, Cause>(): BrnComboboxCommand<Key, Value, Cause> {
	return { type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null };
}

type Closing<Key, Value, Cause> = Extract<BrnComboboxLive<Key, Value, Cause>, { readonly kind: 'closing' }>;

interface Reopening {
	readonly text: 'kept' | 'cleared' | 'asked-to-clear';
	readonly opening: BrnComboboxOpening;
	readonly settle: BrnComboboxSettle;
}

function reopening<Key, Value, Cause>(
	held: Closing<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Reopening {
	const at = held.opening;
	const arrowed: BrnComboboxSettle = { cause: 'opened', opening: at, clearedBy: 'none' };
	const settled = { opening: BRN_COMBOBOX_OPENING_SETTLED, settle: at === 'none' ? BRN_COMBOBOX_LIST_SETTLE : arrowed };
	if (!brnComboboxLeftover(held, context)) {
		const typed = { opening: BRN_COMBOBOX_OPENING_SETTLED, settle: BRN_COMBOBOX_LIST_SETTLE };
		return { text: 'kept', ...(held.typing === 'none' ? settled : typed) };
	}
	switch (context.inputValue.kind) {
		case 'own': {
			const settle: BrnComboboxSettle = at === 'none' ? { cause: 'cleared', opening: at, clearedBy: 'none' } : arrowed;
			return { text: 'cleared', opening: BRN_COMBOBOX_OPENING_SETTLED, settle };
		}
		case 'given': {
			if (at === 'none') return { text: 'asked-to-clear', ...settled };
			return { text: 'asked-to-clear', opening: { kind: 'awaiting-clear', at }, settle: BRN_COMBOBOX_LIST_SETTLE };
		}
	}
}

function reopened<Key, Value, Cause>(
	state: Closing<Key, Value, Cause>,
	modality: BrnFilterModality,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const held = { ...state, ...brnComboboxInputHeld(state, context) };
	const { text, opening, settle } = reopening(held, context);
	const cleared = text === 'cleared';
	return brnComboboxSettled(
		state,
		{
			kind: 'open',
			entries: state.entries,
			value: state.value,
			inputValue: cleared ? '' : held.inputValue,
			inputMode: cleared ? brnComboboxRestingInputMode(state.inputPlacement, state.value, context) : held.inputMode,
			typing: cleared ? 'none' : state.typing,
			pending: state.pending,
			inputPlacement: state.inputPlacement,
			mount: state.mount,
			list: state.list,
			autofill: state.autofill,
			highlight: state.opening === 'none' ? state.highlight : BRN_LIST_NO_HIGHLIGHT,
			modality,
			query: text === 'kept' ? brnComboboxReopenedQuery(state, held.inputValue, context) : 'untouched',
			opening,
			pick: BRN_COMBOBOX_NOT_PICKING,
		},
		context,
		settle,
		text === 'kept' ? [] : [clearedInput()],
	);
}

export function brnComboboxPopupOpened<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	modality: BrnFilterModality,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnComboboxUnchanged(state);
		}
		case 'closed': {
			const held = brnComboboxInputHeld(state, context);
			return brnComboboxSettled(
				state,
				{
					kind: 'open',
					entries: state.entries,
					value: state.value,
					inputValue: held.inputValue,
					inputMode: held.inputMode,
					typing: state.typing,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					highlight: BRN_LIST_NO_HIGHLIGHT,
					modality,
					query: brnComboboxOpenedQuery(state, held.inputValue, context),
					opening: BRN_COMBOBOX_OPENING_SETTLED,
					pick: BRN_COMBOBOX_NOT_PICKING,
				},
				context,
				{ cause: 'opened', opening: state.typing === 'none' ? state.opening : 'none', clearedBy: 'none' },
			);
		}
		case 'closing': {
			return reopened(state, modality, context);
		}
	}
}

export function brnComboboxOpenAnswered<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	answer: 'open-granted' | 'open-refused',
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const answered = brnComboboxTextAnswered(state, answer);
	if (answered === state) return brnComboboxUnchanged(state);
	return brnComboboxSettled(state, answered, context, BRN_COMBOBOX_LIST_SETTLE);
}

export function brnComboboxPopupClosed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnComboboxUnchanged(state);
		}
		case 'open': {
			const clears =
				state.value.kind === 'multiple' && state.inputPlacement === 'beside-trigger' && state.inputValue !== '';
			const cleared: readonly BrnComboboxCommand<Key, Value, Cause>[] = clears ? [clearedInput()] : [];
			return brnComboboxStepped(
				{
					kind: 'closing',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					inputMode: state.inputMode,
					typing: state.typing,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					highlight: state.highlight,
					text: brnComboboxTextLeft(state, context),
					opening: 'none',
				},
				cleared,
			);
		}
	}
}

export function brnComboboxResetInput<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): readonly BrnComboboxCommand<Key, Value, Cause>[] {
	const target = state.inputPlacement === 'in-popup' ? '' : brnComboboxLabelOf(state.value, context);
	if (state.inputValue === target) return [];
	return [
		{
			type: 'propose-input-value',
			value: target,
			reason: target === '' ? 'input-clear' : 'none',
			typed: false,
			cause: null,
		},
	];
}

export function brnComboboxPopupHidden<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnComboboxUnchanged(state);
		}
		case 'closing': {
			return brnComboboxSettled(
				state,
				{
					kind: 'closed',
					entries: state.entries,
					value: state.value,
					inputValue: state.inputValue,
					inputMode: brnComboboxRestingInputMode(state.inputPlacement, state.value, context),
					typing: state.typing,
					pending: state.pending,
					inputPlacement: state.inputPlacement,
					mount: state.mount,
					list: state.list,
					autofill: state.autofill,
					opening: 'none',
				},
				context,
				BRN_COMBOBOX_LIST_SETTLE,
				brnComboboxResetInput<Key, Value, Cause>(state, context),
			);
		}
	}
}
