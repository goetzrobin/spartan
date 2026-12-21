import type { BrnListHighlight } from '@spartan-ng/brain/core';
import { brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import type { BrnAutocompleteSettle, BrnAutocompleteSettleCause } from './brn-autocomplete-list';
import {
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	type BrnAutocompleteAnchor,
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

export function brnAutocompleteReindexed<Key>(
	reindex: BrnAutocompleteReindex,
	from: BrnListHighlight<Key>,
	to: BrnListHighlight<Key>,
	cause: BrnAutocompleteSettleCause,
): BrnAutocompleteReindexed<Key> {
	if (from.kind !== 'item' || to.kind !== 'item' || from.key !== to.key) {
		return { reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED, reportFrom: from };
	}
	const reported = reindex.kind === 'reordering' ? reindex.reported : from.index;
	switch (cause) {
		case 'joined': {
			if (reindex.kind === 'settled' && reported === to.index) return { reindex, reportFrom: from };
			return { reindex: { kind: 'reordering', reported }, reportFrom: null };
		}
		case 'ordered': {
			return { reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED, reportFrom: { ...from, index: reported } };
		}
		case 'opened':
		case 'typed':
		case 'list':
		case 'listed': {
			return reindex.kind === 'reordering' ? { reindex, reportFrom: null } : { reindex, reportFrom: from };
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
		case 'reordering': {
			if (highlight.kind !== 'item' || highlight.index === reindex.reported) return [];
			return [{ type: 'report-highlight', key: highlight.key, index: highlight.index, reason: 'none' }];
		}
	}
}

export function brnAutocompleteAnchorAfter<Key, Value, Cause>(
	anchor: BrnAutocompleteAnchor,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
): BrnAutocompleteAnchor {
	switch (event.type) {
		case 'key-pressed':
		case 'item-hovered':
		case 'items-left':
		case 'input-edited':
		case 'composition-ended':
		case 'clear-pressed':
		case 'item-pressed':
		case 'list-enter-pressed': {
			return 'item';
		}
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'items-ordered':
		case 'matching-changed':
		case 'mode-changed':
		case 'read-only-changed':
		case 'value-changed':
		case 'value-refused':
		case 'input-registered':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'item-link-pressed':
		case 'popup-opened':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return anchor;
		}
	}
}

export function brnAutocompleteAnchored<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	event: BrnAutocompleteEvent<Key, Value, Cause>,
): BrnAutocompleteLive<Key, Value, Cause> {
	if (state.kind !== 'open') return state;
	const anchor = brnAutocompleteAnchorAfter(state.anchor, event);
	return anchor === state.anchor ? state : { ...state, anchor };
}
