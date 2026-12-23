import type { BrnListHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListHighlightAt,
	brnListHighlightIndex,
	brnListNextIndex,
} from '@spartan-ng/brain/core/pure';
import { brnComboboxTowardChips } from './brn-combobox-chip-keys';
import { brnComboboxQueryAfter, brnComboboxTextAsking } from './brn-combobox-closing-text';
import type { BrnComboboxSettleCause } from './brn-combobox-highlight';
import { brnComboboxInputModeAfter } from './brn-combobox-input-mode';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_HANDLED,
	BRN_COMBOBOX_NO_REQUEST,
	type BrnComboboxChangeReason,
	type BrnComboboxClosed,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEvent,
	type BrnComboboxKey,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxRequest,
	type BrnComboboxStep,
	brnComboboxRequesting,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxArrowOpened } from './brn-combobox-opening';
import { brnComboboxPicking } from './brn-combobox-pick';
import { brnComboboxClearCloses, brnComboboxKeyOf, brnComboboxRenderedOf } from './brn-combobox-query';
import { brnComboboxBackspaced, brnComboboxEscapedClosed } from './brn-combobox-removal';
import { brnComboboxProposed } from './brn-combobox-selection';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Open<Key, Value, Cause> = BrnComboboxOpen<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

function editable<Key, Value>(context: BrnComboboxContext<Key, Value>): boolean {
	return !context.disabled && !context.readOnly;
}

function editRequest<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	typed: boolean,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxRequest {
	if (brnComboboxClearCloses(state, value, context) && state.kind === 'open')
		return { kind: 'close', reason: 'input-clear' };
	if (typed && state.kind !== 'open' && context.normalizeQuery(value) !== '') {
		return { kind: 'open', reason: 'input-change' };
	}
	return BRN_COMBOBOX_NO_REQUEST;
}

export function brnComboboxInputEdited<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	typed: boolean,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!editable(context)) return brnComboboxUnchanged(state);
	const commands: BrnComboboxCommand<Key, Value, Cause>[] = [
		{ type: 'propose-input-value', value, reason: 'input-change', typed, cause },
		...(typed ? [{ type: 'reset-scroll' } as const] : []),
	];
	const request = editRequest(state, value, typed, context);
	const edited = request.kind === 'open' ? brnComboboxTextAsking(state, 'edit') : state;
	const cleared = value === '' && state.inputPlacement !== 'in-popup';
	const step =
		cleared && state.value.kind === 'single' && state.value.value !== null
			? brnComboboxProposed(edited, { kind: 'single', value: null }, { reason: 'input-clear' }, cause, commands)
			: brnComboboxStepped(edited, commands);
	return brnComboboxRequesting(step, request);
}

export function brnComboboxComposing<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!editable(context)) return brnComboboxUnchanged(state);
	const query = context.normalizeQuery(value);
	switch (state.kind) {
		case 'open': {
			const closes = brnComboboxClearCloses(state, value, context);
			const keeps = context.autoHighlight !== 'off' && query !== '';
			const cleared = keeps ? state : { ...state, highlight: BRN_LIST_NO_HIGHLIGHT };
			const step = brnComboboxSettled<Key, Value, Cause>(state, cleared, context, BRN_COMBOBOX_LIST_SETTLE);
			return brnComboboxRequesting(step, closes ? { kind: 'close', reason: 'input-clear' } : BRN_COMBOBOX_NO_REQUEST);
		}
		case 'closed':
		case 'closing': {
			if (query === '') return brnComboboxUnchanged(state);
			return brnComboboxRequesting(brnComboboxStepped<Key, Value, Cause>(brnComboboxTextAsking(state, 'composition')), {
				kind: 'open',
				reason: 'input-change',
			});
		}
	}
}

function settleCause(reason: BrnComboboxChangeReason, typed: boolean, query: string): BrnComboboxSettleCause {
	if (reason === 'input-change') {
		if (!typed) return 'list';
		return query === '' ? 'cleared' : 'typed';
	}
	return query === '' ? 'cleared' : 'rewritten';
}

export function brnComboboxInputValueChanged<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	value: string,
	reason: BrnComboboxChangeReason,
	typed: boolean,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const inputMode = brnComboboxInputModeAfter(state, value, reason, typed, context);
	if (state.kind !== 'open')
		return brnComboboxSettled(state, { ...state, inputValue: value, inputMode }, context, BRN_COMBOBOX_LIST_SETTLE);
	const query = brnComboboxQueryAfter(state, value, context);
	return brnComboboxSettled(state, { ...state, inputValue: value, inputMode, query }, context, {
		cause: settleCause(reason, typed, context.normalizeQuery(value)),
		opening: 'none',
		clearedBy: 'none',
	});
}

function moved<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	key: 'arrow-down' | 'arrow-up',
	context: BrnComboboxContext<Key, Value>,
): BrnListHighlight<Key> {
	const rendered = brnComboboxRenderedOf(state, context);
	const index = brnListNextIndex(
		rendered,
		brnListHighlightIndex(state.highlight),
		key === 'arrow-down' ? 'next' : 'previous',
		{
			loopFocus: context.loopFocus,
			allowEscape: context.loopFocus && context.autoHighlight === 'off',
			skipDisabled: false,
		},
	);
	return brnListHighlightAt(rendered, index, 'keyboard');
}

function openKey<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	key: BrnComboboxKey,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const highlighted = state.highlight.kind === 'item' ? state.highlight.key : null;
	switch (key) {
		case 'arrow-down':
		case 'arrow-up': {
			const highlight = moved(state, key, context);
			const step = brnComboboxSettled<Key, Value, Cause>(
				state,
				{ ...state, highlight, modality: 'keyboard' },
				context,
				{ cause: 'list', opening: 'none', clearedBy: 'keyboard' },
			);
			return { ...step, result: BRN_COMBOBOX_HANDLED };
		}
		case 'enter': {
			if (highlighted === null) {
				return brnComboboxRequesting(brnComboboxUnchanged<Key, Value, Cause>(state), {
					kind: 'close',
					reason: 'none',
				});
			}
			return brnComboboxPicking(state, highlighted, cause);
		}
		case 'space': {
			if (state.inputValue !== '') return brnComboboxUnchanged(state);
			if (highlighted === null) return brnComboboxStepped(state, [], BRN_COMBOBOX_CONSUMED);
			return brnComboboxPicking(state, highlighted, cause);
		}
		case 'escape':
		case 'home':
		case 'end':
		case 'backspace':
		case 'other': {
			return brnComboboxUnchanged(state);
		}
	}
}

function closedKey<Key, Value, Cause>(
	state: BrnComboboxClosed<Key, Value, Cause>,
	key: BrnComboboxKey,
	cause: Cause,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'escape': {
			return brnComboboxEscapedClosed(state, cause);
		}
		case 'arrow-down':
		case 'arrow-up': {
			return brnComboboxArrowOpened(state, key);
		}
		case 'enter':
		case 'space':
		case 'home':
		case 'end':
		case 'backspace':
		case 'other': {
			return brnComboboxUnchanged(state);
		}
	}
}

function readOnlyArrow<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	key: 'arrow-down' | 'arrow-up',
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return openKey<Key, Value, Cause>(state, key, cause, context);
		}
		case 'closed': {
			return closedKey(state, key, cause);
		}
		case 'closing': {
			return brnComboboxArrowOpened(state, key);
		}
	}
}

function readOnlyKey<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	key: BrnComboboxKey,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'arrow-down':
		case 'arrow-up': {
			return readOnlyArrow(state, key, cause, context);
		}
		case 'enter': {
			const blocks = state.kind === 'open' && state.highlight.kind === 'item';
			return blocks ? brnComboboxStepped(state, [], BRN_COMBOBOX_CONSUMED) : brnComboboxUnchanged(state);
		}
		case 'space':
		case 'escape':
		case 'home':
		case 'end':
		case 'backspace':
		case 'other': {
			return brnComboboxUnchanged(state);
		}
	}
}

export function brnComboboxKeyPressed<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'key-pressed' }>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const { press, cause } = event;
	if (press.modifiers.length > 0 || press.composing) return brnComboboxUnchanged(state);
	if (context.disabled) return brnComboboxUnchanged(state);
	const key = brnComboboxKeyOf(press.key);
	if (context.readOnly) return readOnlyKey(state, key, cause, context);
	if (key === 'backspace') return brnComboboxBackspaced(state, event.chips, cause) ?? brnComboboxUnchanged(state);
	const toward = brnComboboxTowardChips<Key, Value, Cause>(state, press, event.direction, event.chips);
	if (toward !== null) return toward;
	if (key === 'home' || key === 'end') {
		return brnComboboxStepped(
			state,
			[{ type: 'move-caret', to: key === 'home' ? 'start' : 'end' }],
			BRN_COMBOBOX_CONSUMED,
		);
	}
	switch (state.kind) {
		case 'open': {
			return openKey<Key, Value, Cause>(state, key, cause, context);
		}
		case 'closed': {
			return closedKey(state, key, cause);
		}
		case 'closing': {
			return key === 'arrow-down' || key === 'arrow-up'
				? brnComboboxArrowOpened(state, key)
				: brnComboboxUnchanged(state);
		}
	}
}
