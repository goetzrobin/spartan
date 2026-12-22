import { BRN_TYPEAHEAD_IDLE, brnIsTyping, brnListHighlightAt, brnTypeahead } from '@spartan-ng/brain/core/pure';
import { BRN_SELECT_NOT_ACTIVATING } from './brn-select-activation';
import { brnSelectAnchor } from './brn-select-derived';
import { brnSelectHighlightTo, brnSelectOpenHighlightIndex } from './brn-select-highlight';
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

function indexOf<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	key: Key | null,
): number {
	return key === null ? -1 : state.entries.findIndex((entry) => entry.key === key);
}

export function brnSelectTypeaheadEnabled<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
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

export function brnSelectTypeaheadStart<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): number {
	const selected = indexOf(state, brnSelectAnchor(state, context));
	return selected === -1 ? brnSelectOpenHighlightIndex(state) : selected;
}

interface Matched<Key, Value, List, Mark, Part, Cause> {
	readonly state: BrnSelectLive<Key, Value, List, Mark, Part>;
	readonly commands: readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];
}

function matched<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	index: number,
	cause: Cause,
	context: BrnSelectContext<Value>,
): Matched<Key, Value, List, Mark, Part, Cause> {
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

export function brnSelectTypingAt<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	at: number,
	context: BrnSelectContext<Value>,
): boolean {
	return brnIsTyping(state.typeahead, at, context.typeaheadResetMs);
}

export function brnSelectTyped<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	press: BrnSelectKeyPress<Key>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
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
	const typed = matched<Key, Value, List, Mark, Part, Cause>(
		{ ...state, typeahead: step.state },
		step.match,
		cause,
		context,
	);
	return brnSelectStepped(typed.state, typed.commands, handled, 'none', stops);
}

export function brnSelectTypeaheadWithoutSelection<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectLive<Key, Value, List, Mark, Part> {
	const selected = brnSelectFirstSelected(state.entries, state.value, context) !== null;
	return selected ? state : { ...state, typeahead: BRN_TYPEAHEAD_IDLE };
}

export function brnSelectFocusLeft<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectStepped({ ...state, typeahead: BRN_TYPEAHEAD_IDLE, activation: BRN_SELECT_NOT_ACTIVATING });
		}
		case 'closed':
		case 'closing': {
			return brnSelectStepped({ ...state, typeahead: BRN_TYPEAHEAD_IDLE });
		}
	}
}
