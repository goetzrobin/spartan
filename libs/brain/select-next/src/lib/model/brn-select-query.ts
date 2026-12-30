import type { BrnFilterEntry, BrnFilterResult } from '@spartan-ng/brain/core';
import { brnFilterMatched, brnFilterMatches, brnFilterResultEmpty } from '@spartan-ng/brain/core/pure';
import { brnSelectUnhighlighted } from './brn-select-highlight';
import {
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectLive,
	type BrnSelectState,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;

function filterEntryOf<Key, Value>(entry: BrnSelectEntry<Key, Value>): BrnFilterEntry<Key> {
	return {
		key: entry.key,
		text: entry.label,
		keywords: [],
		group: null,
		disabled: entry.disabled,
		retained: false,
		opensSubmenu: false,
	};
}

function queryOf<Key, Value, List, Mark, Part>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): string {
	return context.controlledQuery ?? state.query;
}

function matchesOf<Key, Value, List, Mark, Part>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnFilterResult<Key> {
	if (!context.filterable) return { kind: 'unfiltered' };
	return brnFilterMatches(state.entries.map(filterEntryOf), queryOf(state, context).trim(), context.matching);
}

export function brnSelectQuery<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): string {
	return state.kind === 'destroyed' ? '' : queryOf(state, context);
}

export function brnSelectItemShown<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	key: Key,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return true;
	return brnFilterMatched(matchesOf(state, context), key);
}

export function brnSelectNothingMatches<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed' || !context.filterable) return false;
	return brnFilterResultEmpty(state.entries.map(filterEntryOf), matchesOf(state, context));
}

export function brnSelectQueryEdited<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	value: string,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (!context.filterable || value === queryOf(state, context)) return brnSelectIgnored(state);
	return brnSelectStepped(state, [{ type: 'propose-query', value, reason: 'input-change' }]);
}

export function brnSelectClearPressed<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (!context.filterable || queryOf(state, context) === '' || context.disabled) return brnSelectIgnored(state);
	return brnSelectStepped(state, [{ type: 'propose-query', value: '', reason: 'clear-press' }], true);
}

export function brnSelectQueryWritten<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	value: string,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (!context.filterable || value === state.query) return brnSelectIgnored(state);
	if (state.kind !== 'open') return brnSelectStepped({ ...state, query: value });
	const { state: next, commands } = brnSelectUnhighlighted<Key, Value, List, Mark, Part, Cause>(
		{ ...state, query: value },
		context,
	);
	return brnSelectStepped(next, commands);
}
