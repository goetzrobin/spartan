import type { BrnListHighlight } from '@spartan-ng/brain/core';
import { brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import type { BrnAutocompleteSettle, BrnAutocompleteSettleCause } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteCommand,
	type BrnAutocompleteEvent,
	type BrnAutocompleteLive,
	type BrnAutocompleteReindex,
} from './brn-autocomplete-model';

export interface BrnAutocompleteReindexed<Key> {
	readonly reindex: BrnAutocompleteReindex;
	readonly reportFrom: BrnListHighlight<Key> | null;
}

function listDriven(cause: BrnAutocompleteSettleCause): boolean {
	switch (cause) {
		case 'joined':
		case 'listed':
		case 'ordered': {
			return true;
		}
		case 'opened':
		case 'typed':
		case 'list': {
			return false;
		}
	}
}

function sameItem<Key>(from: BrnListHighlight<Key>, to: BrnListHighlight<Key>): boolean {
	return from.kind === 'item' && to.kind === 'item' && from.key === to.key;
}

export function brnAutocompleteReindexOf<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
): BrnAutocompleteReindex {
	return state.kind === 'open' ? state.reindex : BRN_AUTOCOMPLETE_REINDEX_SETTLED;
}

function reportedIndex<Key>(reindex: BrnAutocompleteReindex, highlight: BrnListHighlight<Key>): number {
	switch (reindex.kind) {
		case 'settled': {
			return highlight.kind === 'item' ? highlight.index : -1;
		}
		case 'reordering':
		case 'requeried': {
			return reindex.reported;
		}
	}
}

export function brnAutocompleteRequeried<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
): BrnAutocompleteLive<Key, Value, Cause> {
	if (state.kind !== 'open' || state.highlight.kind !== 'item') return state;
	return { ...state, reindex: { kind: 'requeried', reported: reportedIndex(state.reindex, state.highlight) } };
}

function owedFrom<Key>(pending: BrnAutocompleteReindex, from: BrnListHighlight<Key>): BrnListHighlight<Key> {
	return from.kind === 'item' ? { ...from, index: reportedIndex(pending, from) } : from;
}

export function brnAutocompleteReindexed<Key>(
	pending: BrnAutocompleteReindex,
	changed: BrnAutocompleteReindex,
	from: BrnListHighlight<Key>,
	to: BrnListHighlight<Key>,
	cause: BrnAutocompleteSettleCause,
): BrnAutocompleteReindexed<Key> {
	const owed = owedFrom(pending, from);
	const settled = { reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED, reportFrom: owed };
	if (to.kind !== 'item') return settled;
	if (changed !== pending && changed.kind === 'requeried') return { reindex: changed, reportFrom: null };
	switch (cause) {
		case 'joined': {
			if (pending.kind === 'requeried') return { reindex: pending, reportFrom: null };
			if (!sameItem(from, to)) return settled;
			const reported = reportedIndex(pending, from);
			if (pending.kind === 'settled' && reported === to.index) return settled;
			return { reindex: { kind: 'reordering', reported }, reportFrom: null };
		}
		case 'ordered': {
			return settled;
		}
		case 'opened':
		case 'typed':
		case 'list':
		case 'listed': {
			return pending.kind === 'reordering' && sameItem(from, to) ? { reindex: pending, reportFrom: null } : settled;
		}
	}
}

export function brnAutocompleteHighlightCommands<Key, Cause>(
	from: BrnListHighlight<Key> | null,
	to: BrnListHighlight<Key>,
	settle: BrnAutocompleteSettle,
): readonly BrnAutocompleteCommand<Key, Cause>[] {
	if (from === null) return [];
	const commands = brnListHighlightCommands(from, to, settle.clearedBy);
	if (!listDriven(settle.cause) || !sameItem(from, to)) return commands;
	return commands.map((command) => (command.type === 'report-highlight' ? { ...command, reason: 'none' } : command));
}

export function brnAutocompleteReindexFlushed<Key, Cause>(
	reindex: BrnAutocompleteReindex,
	highlight: BrnListHighlight<Key>,
): readonly BrnAutocompleteCommand<Key, Cause>[] {
	switch (reindex.kind) {
		case 'settled': {
			return [];
		}
		case 'reordering':
		case 'requeried': {
			if (highlight.kind !== 'item' || highlight.index === reindex.reported) return [];
			return [{ type: 'report-highlight', key: highlight.key, index: highlight.index, reason: 'none' }];
		}
	}
}

function refreshes<Key, Value, Cause>(event: BrnAutocompleteEvent<Key, Value, Cause>): boolean {
	switch (event.type) {
		case 'item-added':
		case 'item-removed':
		case 'items-ordered':
		case 'value-changed': {
			return true;
		}
		case 'item-changed':
		case 'matching-changed':
		case 'mode-changed':
		case 'read-only-changed':
		case 'value-refused':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'input-registered':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'clear-pressed':
		case 'popup-opened':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return false;
		}
	}
}

export interface BrnAutocompleteRequeryResolution<Key, Value, Cause> {
	readonly state: BrnAutocompleteLive<Key, Value, Cause>;
	readonly commands: readonly BrnAutocompleteCommand<Key, Cause>[];
}

export function brnAutocompleteRequeryResolved<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
): BrnAutocompleteRequeryResolution<Key, Value, Cause> {
	if (state.kind !== 'open' || state.reindex.kind !== 'requeried' || refreshes(event)) return { state, commands: [] };
	return {
		state: { ...state, reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED },
		commands: brnAutocompleteReindexFlushed(state.reindex, state.highlight),
	};
}
