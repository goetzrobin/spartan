import type { BrnListHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListHighlightAt,
	brnListHighlightIndex,
	brnListNextIndex,
} from '@spartan-ng/brain/core/pure';
import type { BrnFilterKeyPress } from '@spartan-ng/brain/filter-next';
import type { BrnComboboxSettleCause } from './brn-combobox-highlight';
import { BRN_COMBOBOX_LIST_SETTLE, brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_HANDLED,
	BRN_COMBOBOX_NO_REQUEST,
	type BrnComboboxChangeReason,
	type BrnComboboxClosed,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxInputPlacement,
	type BrnComboboxKey,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxQueryMode,
	type BrnComboboxRequest,
	type BrnComboboxStep,
	brnComboboxRequesting,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import {
	brnComboboxClearCloses,
	brnComboboxKeyOf,
	brnComboboxLabelOf,
	brnComboboxRenderedOf,
} from './brn-combobox-query';
import { brnComboboxBackspaced, brnComboboxEscapedClosed } from './brn-combobox-removal';
import { brnComboboxPickRequest, brnComboboxProposed } from './brn-combobox-selection';

type Live<Key, Value> = BrnComboboxLive<Key, Value>;
type Open<Key, Value> = BrnComboboxOpen<Key, Value>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

function editable<Key, Value>(context: BrnComboboxContext<Key, Value>): boolean {
	return !context.disabled && !context.readOnly;
}

function editRequest<Key, Value>(
	state: Live<Key, Value>,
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
	state: Live<Key, Value>,
	value: string,
	typed: boolean,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!editable(context)) return brnComboboxUnchanged(state);
	const commands: BrnComboboxCommand<Key, Value, Cause>[] = [
		{ type: 'propose-input-value', value, reason: 'input-change', typed, cause },
	];
	const request = editRequest(state, value, typed, context);
	const cleared = value === '' && state.inputPlacement !== 'in-popup';
	const step =
		cleared && state.value.kind === 'single' && state.value.value !== null
			? brnComboboxProposed(state, { kind: 'single', value: null }, { reason: 'input-clear' }, cause, commands)
			: brnComboboxStepped(state, commands);
	return brnComboboxRequesting(step, request);
}

export function brnComboboxComposing<Key, Value, Cause>(
	state: Live<Key, Value>,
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
			return brnComboboxRequesting(brnComboboxUnchanged<Key, Value, Cause>(state), {
				kind: 'open',
				reason: 'input-change',
			});
		}
	}
}

function queryModeAfter<Key, Value>(
	mode: BrnComboboxQueryMode,
	value: string,
	reason: BrnComboboxChangeReason,
	typed: boolean,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxQueryMode {
	if (reason !== 'input-change') return 'label';
	return typed && context.normalizeQuery(value) !== '' ? 'typed' : mode;
}

function settleCause(reason: BrnComboboxChangeReason, typed: boolean, query: string): BrnComboboxSettleCause {
	if (reason === 'input-change') return typed ? 'typed' : 'list';
	return query === '' ? 'cleared' : 'list';
}

export function brnComboboxInputValueChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: string,
	reason: BrnComboboxChangeReason,
	typed: boolean,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const query = queryModeAfter(state.query, value, reason, typed, context);
	if (state.kind !== 'open')
		return brnComboboxSettled(state, { ...state, inputValue: value, query }, context, BRN_COMBOBOX_LIST_SETTLE);
	return brnComboboxSettled(state, { ...state, inputValue: value, query }, context, {
		cause: settleCause(reason, typed, context.normalizeQuery(value)),
		opening: 'none',
		clearedBy: 'none',
	});
}

function moved<Key, Value>(
	state: Open<Key, Value>,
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
	state: Open<Key, Value>,
	key: BrnComboboxKey,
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
			return brnComboboxStepped(state, [{ type: 'click-item', key: highlighted }], {
				...BRN_COMBOBOX_CONSUMED,
				request: brnComboboxPickRequest(state, highlighted, context),
			});
		}
		case 'space': {
			if (state.inputValue !== '') return brnComboboxUnchanged(state);
			const click: readonly BrnComboboxCommand<Key, Value, Cause>[] =
				highlighted === null ? [] : [{ type: 'click-item', key: highlighted }];
			return brnComboboxStepped(state, click, BRN_COMBOBOX_CONSUMED);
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
	state: BrnComboboxClosed<Key, Value>,
	key: BrnComboboxKey,
	cause: Cause,
): Step<Key, Value, Cause> {
	switch (key) {
		case 'escape': {
			return brnComboboxEscapedClosed(state, cause);
		}
		case 'arrow-down':
		case 'arrow-up': {
			return brnComboboxStepped({ ...state, opening: key === 'arrow-down' ? 'first' : 'last' }, [], {
				...BRN_COMBOBOX_HANDLED,
				request: { kind: 'open', reason: 'list-navigation' },
			});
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

export function brnComboboxKeyPressed<Key, Value, Cause>(
	state: Live<Key, Value>,
	press: BrnFilterKeyPress,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (press.modifiers.length > 0 || press.composing) return brnComboboxUnchanged(state);
	if (!editable(context)) {
		const blocks =
			context.readOnly && press.key === 'Enter' && state.kind === 'open' && state.highlight.kind === 'item';
		return blocks ? brnComboboxStepped(state, [], BRN_COMBOBOX_CONSUMED) : brnComboboxUnchanged(state);
	}
	const key = brnComboboxKeyOf(press.key);
	if (key === 'backspace') return brnComboboxBackspaced(state, cause) ?? brnComboboxUnchanged(state);
	if (key === 'home' || key === 'end') {
		return brnComboboxStepped(
			state,
			[{ type: 'move-caret', to: key === 'home' ? 'start' : 'end' }],
			BRN_COMBOBOX_CONSUMED,
		);
	}
	switch (state.kind) {
		case 'open': {
			return openKey<Key, Value, Cause>(state, key, context);
		}
		case 'closed': {
			return closedKey(state, key, cause);
		}
		case 'closing': {
			return brnComboboxUnchanged(state);
		}
	}
}

export function brnComboboxInputRegistered<Key, Value, Cause>(
	state: Live<Key, Value>,
	placement: BrnComboboxInputPlacement,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const target = registeredInputValue(state, placement, context);
	if (state.inputPlacement === placement && target === state.inputValue) return brnComboboxUnchanged(state);
	const placed: Live<Key, Value> = { ...state, inputPlacement: placement };
	const commands: readonly BrnComboboxCommand<Key, Value, Cause>[] =
		target === state.inputValue
			? []
			: [{ type: 'propose-input-value', value: target, reason: 'none', typed: false, cause: null }];
	return brnComboboxStepped(placed, commands);
}

function registeredInputValue<Key, Value>(
	state: Live<Key, Value>,
	placement: BrnComboboxInputPlacement,
	context: BrnComboboxContext<Key, Value>,
): string {
	if (context.inputValueSeeded) return state.inputValue;
	switch (placement) {
		case 'in-popup': {
			return '';
		}
		case 'beside-trigger': {
			const moved = state.inputPlacement !== placement && state.value.kind === 'single';
			return moved ? brnComboboxLabelOf(state.value, context) : state.inputValue;
		}
	}
}
