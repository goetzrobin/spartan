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
	type BrnComboboxChangeReason,
	type BrnComboboxClosed,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxKey,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxQueryMode,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxClearCloses, brnComboboxKeyOf, brnComboboxRenderedOf } from './brn-combobox-query';
import { brnComboboxBackspaced, brnComboboxEscapedClosed, brnComboboxProposed } from './brn-combobox-selection';

type Live<Key, Value> = BrnComboboxLive<Key, Value>;
type Open<Key, Value> = BrnComboboxOpen<Key, Value>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

function editable<Key, Value>(context: BrnComboboxContext<Key, Value>): boolean {
	return !context.disabled && !context.readOnly;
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
	const cleared = value === '' && !context.inputInsidePopup;
	if (brnComboboxClearCloses(value, context) && state.kind === 'open') {
		commands.push({ type: 'request-close', reason: 'input-clear', cause });
	}
	if (typed && state.kind !== 'open' && context.normalizeQuery(value) !== '') {
		commands.push({ type: 'request-open', reason: 'input-change', cause });
	}
	if (cleared && state.value.kind === 'single' && state.value.value !== null) {
		return brnComboboxProposed(state, { kind: 'single', value: null }, 'input-clear', cause, commands);
	}
	return brnComboboxStepped(state, commands);
}

export function brnComboboxComposing<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: string,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!editable(context)) return brnComboboxUnchanged(state);
	const query = context.normalizeQuery(value);
	switch (state.kind) {
		case 'open': {
			const closes = brnComboboxClearCloses(value, context);
			const keeps = context.autoHighlight !== 'off' && query !== '';
			const cleared = keeps ? state : { ...state, highlight: BRN_LIST_NO_HIGHLIGHT };
			const step = brnComboboxSettled<Key, Value, Cause>(state, cleared, context, BRN_COMBOBOX_LIST_SETTLE);
			const close: readonly BrnComboboxCommand<Key, Value, Cause>[] = closes
				? [{ type: 'request-close', reason: 'input-clear', cause }]
				: [];
			return { ...step, commands: [...close, ...step.commands] };
		}
		case 'closed':
		case 'closing': {
			if (query === '') return brnComboboxUnchanged(state);
			return brnComboboxStepped(state, [{ type: 'request-open', reason: 'input-change', cause }]);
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
				return brnComboboxStepped(state, [{ type: 'request-close', reason: 'none', cause }]);
			}
			return brnComboboxStepped(state, [{ type: 'click-item', key: highlighted }], BRN_COMBOBOX_CONSUMED);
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
			return brnComboboxStepped(
				{ ...state, opening: key === 'arrow-down' ? 'first' : 'last' },
				[{ type: 'request-open', reason: 'list-navigation', cause }],
				BRN_COMBOBOX_HANDLED,
			);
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
			return openKey(state, key, cause, context);
		}
		case 'closed': {
			return closedKey(state, key, cause);
		}
		case 'closing': {
			return brnComboboxUnchanged(state);
		}
	}
}
