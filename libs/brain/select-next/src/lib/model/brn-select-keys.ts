import type { BrnSequenceMove } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnFilterKeyAction,
	brnListHighlightOf,
	brnListNextIndex,
} from '@spartan-ng/brain/core/pure';
import { brnSelectActivationHeld } from './brn-select-activation';
import { brnSelectEntryDisabled } from './brn-select-derived';
import { brnSelectHighlightMoved, brnSelectHighlightTo } from './brn-select-highlight';
import {
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectKeyPress,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectQueryOf, brnSelectShownEntries } from './brn-select-query';
import { brnSelectCommit, brnSelectCommitCloses } from './brn-select-selection';
import { brnSelectTyped, brnSelectTypingAt } from './brn-select-typing';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;
type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;
type Step<Key, Value, List, Mark, Part, Cause> = BrnSelectStep<Key, Value, List, Mark, Part, Cause>;
type KeyPressed<Key, Value, List, Mark, Part, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
	{ readonly type: 'key-pressed' }
>;

const LIST_MOVES: Readonly<Record<string, BrnSequenceMove>> = {
	ArrowDown: 'next',
	ArrowUp: 'previous',
	Home: 'first',
	End: 'last',
};

export function brnSelectIsTypeaheadKey<Key>(press: BrnSelectKeyPress<Key>): boolean {
	return press.key.length === 1 && press.modifiers.every((modifier) => modifier === 'Shift');
}

function typeaheadKey<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	if (!brnSelectIsTypeaheadKey(press)) return brnSelectIgnored(state);
	return brnSelectTyped(state, press, cause, context);
}

function triggerKey<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	if (state.kind === 'open' && context.filterable) return relayedKey(state, press, context);
	if (press.key !== 'ArrowDown' && press.key !== 'ArrowUp') return typeaheadKey(state, press, cause, context);
	switch (state.kind) {
		case 'open': {
			return brnSelectStepped(state, [], true);
		}
		case 'closed':
		case 'closing': {
			if (context.disabled) return brnSelectIgnored(state);
			const opening = press.key === 'ArrowUp' ? 'last' : 'first';
			return brnSelectStepped({ ...state, opening }, [], true, 'open');
		}
	}
}

function tabKey<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
): Step<Key, Value, List, Mark, Part, Cause> {
	return brnSelectStepped(state, [], true, press.modifiers.includes('Shift') ? 'tab-backward' : 'tab-forward');
}

function popupKey<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	if (press.key === 'Tab') return tabKey(state, press);
	const move = LIST_MOVES[press.key];
	switch (state.kind) {
		case 'open': {
			if (move === undefined) return typeaheadKey(state, press, cause, context);
			const moved = brnSelectHighlightMoved<Key, Value, List, Mark, Part, Cause>(state, move, context);
			return brnSelectStepped(moved.state, moved.commands, true);
		}
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
	}
}

function activated<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	key: Key,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	const entry = state.entries.find((candidate) => candidate.key === key);
	if (entry === undefined || brnSelectEntryDisabled(entry, context)) return brnSelectIgnored(state);
	if (brnSelectActivationHeld(state.activation)) return brnSelectStepped(state, [], true);
	const activating: Open<Key, Value, List, Mark, Part> = { ...state, activation: { kind: 'echoing', key } };
	return brnSelectStepped(
		activating,
		[...brnSelectCommit(activating, entry, cause, context), { type: 'click-item', key }],
		true,
		brnSelectCommitCloses(activating, context) ? 'close' : 'none',
	);
}

function itemKey<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	key: Key,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	if (press.key !== 'Enter' && press.key !== ' ') return brnSelectIgnored(state);
	switch (state.kind) {
		case 'open': {
			if (press.key === ' ' && brnSelectTypingAt(state, press.at, context)) {
				return brnSelectTyped(state, press, cause, context);
			}
			return activated(state, key, cause, context);
		}
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
	}
}

function shownMoved<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	move: BrnSequenceMove,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	const shown = brnSelectShownEntries(state, context);
	const { highlight } = state;
	const current = highlight.kind === 'item' ? shown.findIndex((entry) => entry.key === highlight.key) : -1;
	const options = { loopFocus: true, allowEscape: true, skipDisabled: false };
	const target = shown[brnListNextIndex(shown, current, move, options)];
	const next = target === undefined ? BRN_LIST_NO_HIGHLIGHT : brnListHighlightOf(state.entries, target.key, 'keyboard');
	const moved = brnSelectHighlightTo<Key, Value, List, Mark, Part, Cause>(state, next, 'keyboard', context);
	return brnSelectStepped(moved.state, moved.commands, true);
}

function inputKey<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	if (!context.filterable) return press.key === 'Tab' ? tabKey(state, press) : brnSelectIgnored(state);
	if (state.kind !== 'open') return brnSelectIgnored(state);
	const keyed: Open<Key, Value, List, Mark, Part> = { ...state, modality: 'keyboard' };
	const { highlight } = keyed;
	const action = brnFilterKeyAction(
		{ key: press.key, modifiers: press.modifiers, composing: press.composing, caret: { kind: 'none' } },
		{
			orientation: 'vertical',
			rtl: false,
			hasActiveItem: highlight.kind === 'item',
			activeItemOpensSubmenu: false,
			hasValue: brnSelectQueryOf(keyed, context) !== '',
		},
	);
	switch (action) {
		case 'navigate': {
			const move = LIST_MOVES[press.key];
			return move === undefined ? brnSelectStepped(keyed) : shownMoved(keyed, move, context);
		}
		case 'activate': {
			return highlight.kind === 'item' ? activated(keyed, highlight.key, cause, context) : brnSelectStepped(keyed);
		}
		case 'block': {
			return brnSelectStepped(keyed, [], true);
		}
		case 'close':
		case 'ignore': {
			return press.key === 'Tab' ? tabKey(keyed, press) : brnSelectStepped(keyed);
		}
		case 'edit':
		case 'enter-list':
		case 'submenu': {
			return brnSelectStepped(keyed);
		}
	}
}

function relayedKey<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	const typing = brnSelectIsTypeaheadKey(press) && press.key !== ' ';
	if (typing) return brnSelectStepped(state, [{ type: 'focus-input' }]);
	if (press.key !== 'ArrowDown' && press.key !== 'ArrowUp') return brnSelectIgnored(state);
	const moved = shownMoved<Key, Value, List, Mark, Part, Cause>(
		{ ...state, modality: 'keyboard' },
		press.key === 'ArrowUp' ? 'previous' : 'next',
		context,
	);
	return brnSelectStepped(moved.state, [{ type: 'focus-input' }, ...moved.commands], true);
}

export function brnSelectKeyPressed<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: KeyPressed<Key, Value, List, Mark, Part, Cause>,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Mark, Part, Cause> {
	const { press, cause } = event;
	switch (press.on.kind) {
		case 'trigger': {
			return triggerKey(state, press, cause, context);
		}
		case 'popup': {
			return popupKey(state, press, cause, context);
		}
		case 'text-field': {
			return inputKey(state, press, cause, context);
		}
		case 'item': {
			return itemKey(state, press, press.on.key, cause, context);
		}
	}
}
