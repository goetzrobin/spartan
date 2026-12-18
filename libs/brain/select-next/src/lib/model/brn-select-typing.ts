import { BRN_TYPEAHEAD_IDLE, brnIsTyping, brnListHighlightAt, brnTypeahead } from '@spartan-ng/brain/core/pure';
import { brnSelectAnchor, brnSelectHighlightedIndex } from './brn-select-derived';
import { brnSelectHighlightTo } from './brn-select-highlight';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectKeyPress,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectFirstSelected } from './brn-select-selection';

function indexOf<Key, Value>(state: BrnSelectLive<Key, Value>, key: Key | null): number {
	return key === null ? -1 : state.entries.findIndex((entry) => entry.key === key);
}

export function brnSelectTypeaheadEnabled<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	context: BrnSelectContext<Value>,
): boolean {
	if (context.disabled) return false;
	switch (state.kind) {
		case 'open': {
			return !context.filterable;
		}
		case 'closed':
		case 'closing': {
			return !context.readOnly && state.value.kind === 'single';
		}
	}
}

export function brnSelectTypeaheadStart<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	context: BrnSelectContext<Value>,
): number {
	const selected = indexOf(state, brnSelectAnchor(state, context));
	return selected === -1 ? brnSelectHighlightedIndex(state) : selected;
}

interface Matched<Key, Value, Cause> {
	readonly state: BrnSelectLive<Key, Value>;
	readonly commands: readonly BrnSelectCommand<Key, Value, Cause>[];
}

function matched<Key, Value, Cause>(
	state: BrnSelectLive<Key, Value>,
	index: number,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Matched<Key, Value, Cause> {
	const entry = state.entries[index];
	if (entry === undefined) return { state, commands: [] };
	switch (state.kind) {
		case 'open': {
			return brnSelectHighlightTo(state, brnListHighlightAt(state.entries, index, 'keyboard'), 'keyboard', context);
		}
		case 'closed':
		case 'closing': {
			const value = { kind: 'single', value: entry.value } as const;
			return { state, commands: [{ type: 'propose-change', value, reason: 'none', cause, toggled: null }] };
		}
	}
}

export function brnSelectTypingAt<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	at: number,
	context: BrnSelectContext<Value>,
): boolean {
	return brnIsTyping(state.typeahead, at, context.typeaheadResetMs);
}

export function brnSelectTyped<Key, Value, Cause>(
	state: BrnSelectLive<Key, Value>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	if (!brnSelectTypeaheadEnabled(state, context)) return brnSelectIgnored(state);
	const typing = brnSelectTypingAt(state, press.at, context);
	const labels = state.entries.map((entry) => (entry.disabled ? null : entry.label));
	const step = brnTypeahead(
		state.typeahead,
		press.key,
		press.at,
		labels,
		brnSelectTypeaheadStart(state, context),
		context.typeaheadResetMs,
	);
	const handled = press.key === ' ' ? typing : state.kind === 'open';
	const stops = handled && press.on.kind !== 'trigger';
	const typed = matched<Key, Value, Cause>({ ...state, typeahead: step.state }, step.match, cause, context);
	return brnSelectStepped(typed.state, typed.commands, handled, 'none', stops);
}

export function brnSelectTypeaheadWithoutSelection<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectLive<Key, Value> {
	const selected = brnSelectFirstSelected(state.entries, state.value, context) !== null;
	return selected ? state : { ...state, typeahead: BRN_TYPEAHEAD_IDLE };
}
