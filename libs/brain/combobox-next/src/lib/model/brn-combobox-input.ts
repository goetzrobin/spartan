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
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxRendered } from './brn-combobox-query';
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
		{ type: 'propose-input-value', value, reason: 'input-change', cause },
	];
	const cleared = value === '' && !context.inputInsidePopup;
	if (cleared && !context.openOnInputClick && state.kind === 'open') {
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
			const closes = value === '' && !context.openOnInputClick && !context.inputInsidePopup;
			const keeps = context.autoHighlight !== false && query !== '';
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

function settleCause(reason: BrnComboboxChangeReason, query: string): BrnComboboxSettleCause {
	if (reason === 'input-change') return 'typed';
	return query === '' ? 'cleared' : 'list';
}

export function brnComboboxInputValueChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	value: string,
	reason: BrnComboboxChangeReason,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (state.kind !== 'open')
		return brnComboboxSettled(state, { ...state, inputValue: value }, context, BRN_COMBOBOX_LIST_SETTLE);
	const typed = reason === 'input-change';
	const queryChanged = state.queryChanged || (typed && context.normalizeQuery(value) !== '');
	return brnComboboxSettled(state, { ...state, inputValue: value, queryChanged }, context, {
		cause: settleCause(reason, context.normalizeQuery(value)),
		opening: 'none',
		clearedBy: 'none',
	});
}

function moved<Key, Value>(
	state: Open<Key, Value>,
	key: string,
	context: BrnComboboxContext<Key, Value>,
): BrnListHighlight<Key> {
	const rendered = brnComboboxRendered(state.entries, state.result, context.limit);
	const index = brnListNextIndex(
		rendered,
		brnListHighlightIndex(state.highlight),
		key === 'ArrowDown' ? 'next' : 'previous',
		{
			loopFocus: context.loopFocus,
			allowEscape: context.loopFocus && context.autoHighlight === false,
			skipDisabled: false,
		},
	);
	return brnListHighlightAt(rendered, index, 'keyboard');
}

function openKey<Key, Value, Cause>(
	state: Open<Key, Value>,
	press: BrnFilterKeyPress,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const highlighted = state.highlight.kind === 'item' ? state.highlight.key : null;
	switch (press.key) {
		case 'ArrowDown':
		case 'ArrowUp': {
			const highlight = moved(state, press.key, context);
			const step = brnComboboxSettled<Key, Value, Cause>(
				state,
				{ ...state, highlight, modality: 'keyboard' },
				context,
				{ cause: 'list', opening: 'none', clearedBy: 'keyboard' },
			);
			return { ...step, result: BRN_COMBOBOX_HANDLED };
		}
		case 'Enter': {
			if (highlighted === null) {
				return brnComboboxStepped(state, [{ type: 'request-close', reason: 'none', cause }]);
			}
			return brnComboboxStepped(state, [{ type: 'click-item', key: highlighted }], BRN_COMBOBOX_CONSUMED);
		}
		case ' ': {
			if (state.inputValue !== '') return brnComboboxUnchanged(state);
			const click: readonly BrnComboboxCommand<Key, Value, Cause>[] =
				highlighted === null ? [] : [{ type: 'click-item', key: highlighted }];
			return brnComboboxStepped(state, click, BRN_COMBOBOX_CONSUMED);
		}
		default: {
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
	if (press.key === 'Backspace') return brnComboboxBackspaced(state, cause) ?? brnComboboxUnchanged(state);
	if (press.key === 'Home' || press.key === 'End') {
		return brnComboboxStepped(
			state,
			[{ type: 'move-caret', to: press.key === 'Home' ? 'start' : 'end' }],
			BRN_COMBOBOX_CONSUMED,
		);
	}
	switch (state.kind) {
		case 'open': {
			return openKey(state, press, cause, context);
		}
		case 'closed': {
			if (press.key === 'Escape') return brnComboboxEscapedClosed(state, cause);
			if (press.key !== 'ArrowDown' && press.key !== 'ArrowUp') return brnComboboxUnchanged(state);
			return brnComboboxStepped(
				{ ...state, opening: press.key === 'ArrowDown' ? 'first' : 'last' },
				[{ type: 'request-open', reason: 'list-navigation', cause }],
				BRN_COMBOBOX_HANDLED,
			);
		}
		case 'closing': {
			return brnComboboxUnchanged(state);
		}
	}
}
