import type { BrnListHighlight } from '@spartan-ng/brain/core';
import { brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import {
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteCommand,
	type BrnAutocompleteEntry,
	type BrnAutocompleteLive,
	type BrnAutocompleteReindex,
} from './brn-autocomplete-model';
import type { BrnAutocompleteSettle, BrnAutocompleteSettleCause } from './brn-autocomplete-settle';

export interface BrnAutocompleteReindexed<Key> {
	readonly reindex: BrnAutocompleteReindex;
	readonly reportFrom: BrnListHighlight<Key> | null;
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
	const render = state.reindex.kind === 'settled' ? 'none' : state.reindex.render;
	return { ...state, reindex: { kind: 'requeried', reported: reportedIndex(state.reindex, state.highlight), render } };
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
	switch (cause) {
		case 'joined': {
			if (pending.kind === 'requeried') return { reindex: pending, reportFrom: null };
			if (!sameItem(from, to)) return settled;
			const reported = reportedIndex(pending, from);
			if (pending.kind === 'settled' && reported === to.index) return settled;
			const render = pending.kind === 'settled' ? 'none' : pending.render;
			return { reindex: { kind: 'reordering', reported, render }, reportFrom: null };
		}
		case 'ordered': {
			return settled;
		}
		case 'requeried': {
			return changed.kind === 'requeried' ? { reindex: changed, reportFrom: null } : settled;
		}
		case 'opened':
		case 'typed':
		case 'list':
		case 'listed': {
			return pending.kind === 'reordering' && sameItem(from, to) ? { reindex: pending, reportFrom: null } : settled;
		}
	}
}

export function brnAutocompleteRenderAwaited(reindex: BrnAutocompleteReindex): boolean {
	switch (reindex.kind) {
		case 'settled': {
			return false;
		}
		case 'reordering':
		case 'requeried': {
			return reindex.render === 'awaiting';
		}
	}
}

export function brnAutocompleteRenderRequested(reindex: BrnAutocompleteReindex): {
	readonly reindex: BrnAutocompleteReindex;
	readonly awaits: boolean;
} {
	switch (reindex.kind) {
		case 'settled': {
			return { reindex, awaits: false };
		}
		case 'reordering':
		case 'requeried': {
			if (reindex.render === 'awaiting') return { reindex, awaits: false };
			return { reindex: { ...reindex, render: 'awaiting' }, awaits: true };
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
	if (settle.movedBy === 'user' || !sameItem(from, to)) return commands;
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

export function brnAutocompleteOrdered<Key, Value>(
	entries: readonly BrnAutocompleteEntry<Key, Value>[],
	order: readonly Key[],
): readonly BrnAutocompleteEntry<Key, Value>[] {
	const rank = (entry: BrnAutocompleteEntry<Key, Value>): number => {
		const index = order.indexOf(entry.key);
		return index === -1 ? order.length : index;
	};
	return [...entries].sort((a, b) => rank(a) - rank(b));
}
