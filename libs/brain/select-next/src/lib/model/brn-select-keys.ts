import type { BrnSequenceMove } from '@spartan-ng/brain/core';
import { brnSelectActivationHeld } from './brn-select-activation';
import { brnSelectEntryDisabled } from './brn-select-derived';
import { brnSelectHighlightMoved } from './brn-select-highlight';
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
import { brnSelectCommit, brnSelectCommitCloses } from './brn-select-selection';
import { brnSelectTyped, brnSelectTypingAt } from './brn-select-typing';

type Live<Key, Value, List> = BrnSelectLive<Key, Value, List>;
type Step<Key, Value, List, Cause> = BrnSelectStep<Key, Value, List, Cause>;
type KeyPressed<Key, Value, List, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Cause>,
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

function typeaheadKey<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Cause> {
	if (!brnSelectIsTypeaheadKey(press)) return brnSelectIgnored(state);
	return brnSelectTyped(state, press, cause, context);
}

function triggerKey<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Cause> {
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

function popupKey<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Cause> {
	if (press.key === 'Tab') {
		return brnSelectStepped(state, [], true, press.modifiers.includes('Shift') ? 'tab-backward' : 'tab-forward');
	}
	const move = LIST_MOVES[press.key];
	switch (state.kind) {
		case 'open': {
			if (move === undefined) return typeaheadKey(state, press, cause, context);
			const moved = brnSelectHighlightMoved<Key, Value, List, Cause>(state, move, context);
			return brnSelectStepped(moved.state, moved.commands, true);
		}
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
	}
}

function itemKey<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	press: BrnSelectKeyPress<Key>,
	key: Key,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Cause> {
	if (press.key !== 'Enter' && press.key !== ' ') return brnSelectIgnored(state);
	switch (state.kind) {
		case 'open': {
			if (press.key === ' ' && brnSelectTypingAt(state, press.at, context)) {
				return brnSelectTyped(state, press, cause, context);
			}
			const entry = state.entries.find((candidate) => candidate.key === key);
			if (entry === undefined || brnSelectEntryDisabled(entry, context)) return brnSelectIgnored(state);
			if (brnSelectActivationHeld(state.activation)) return brnSelectStepped(state, [], true);
			const activating: BrnSelectOpen<Key, Value, List> = { ...state, activation: { kind: 'echoing', key } };
			return brnSelectStepped(
				activating,
				[...brnSelectCommit(activating, entry, cause, context), { type: 'click-item', key }],
				true,
				brnSelectCommitCloses(activating, context) ? 'close' : 'none',
			);
		}
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
	}
}

export function brnSelectKeyPressed<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	event: KeyPressed<Key, Value, List, Cause>,
	context: BrnSelectContext<Value>,
): Step<Key, Value, List, Cause> {
	const { press, cause } = event;
	switch (press.on.kind) {
		case 'trigger': {
			return triggerKey(state, press, cause, context);
		}
		case 'popup': {
			return popupKey(state, press, cause, context);
		}
		case 'item': {
			return itemKey(state, press, press.on.key, cause, context);
		}
	}
}
