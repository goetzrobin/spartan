import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListHighlightAt,
	brnListHighlightOf,
	brnListNextIndex,
	brnListSameHighlight,
} from '@spartan-ng/brain/core/pure';
import type {
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxLive,
	BrnComboboxOpen,
} from './brn-combobox-model';
import { brnComboboxAutoHighlights, brnComboboxFilterQuery, brnComboboxSelectedKeys } from './brn-combobox-query';

export type BrnComboboxSettleCause = 'opened' | 'typed' | 'list' | 'listed' | 'cleared';

type Rendered<Key, Value> = readonly BrnComboboxEntry<Key, Value>[];

export function brnComboboxFirst<Key, Value>(
	rendered: Rendered<Key, Value>,
	at: BrnOpenHighlight,
	reason: BrnHighlightReason,
) {
	const options = { loopFocus: false, allowEscape: false, skipDisabled: true };
	switch (at) {
		case 'first':
		case 'last': {
			return brnListHighlightAt<Key>(rendered, brnListNextIndex(rendered, -1, at, options), reason);
		}
		case 'none': {
			return BRN_LIST_NO_HIGHLIGHT;
		}
	}
}

function selectedHighlight<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	rendered: Rendered<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnListHighlight<Key> {
	const selected = brnComboboxSelectedKeys(state, context)[0];
	return selected === undefined ? BRN_LIST_NO_HIGHLIGHT : brnListHighlightOf(rendered, selected, 'none');
}

function autoHighlights<Key, Value>(state: BrnComboboxOpen<Key, Value>, context: BrnComboboxContext<Key, Value>) {
	return brnComboboxAutoHighlights(brnComboboxFilterQuery(state, context), context);
}

function kept<Key, Value>(highlight: BrnListHighlight<Key>, rendered: Rendered<Key, Value>): BrnListHighlight<Key> {
	switch (highlight.kind) {
		case 'none': {
			return highlight;
		}
		case 'item': {
			return brnListHighlightOf(rendered, highlight.key, highlight.reason);
		}
	}
}

export function brnComboboxSettledHighlight<Key, Value>(
	state: BrnComboboxOpen<Key, Value>,
	rendered: Rendered<Key, Value>,
	cause: BrnComboboxSettleCause,
	opening: BrnOpenHighlight,
	context: BrnComboboxContext<Key, Value>,
): BrnListHighlight<Key> {
	const auto = autoHighlights(state, context);
	const first = auto ? brnComboboxFirst(rendered, 'first', 'none') : BRN_LIST_NO_HIGHLIGHT;
	switch (cause) {
		case 'opened': {
			const selected = selectedHighlight(state, rendered, context);
			if (selected.kind === 'item') return selected;
			return opening === 'none' ? first : brnComboboxFirst(rendered, opening, 'keyboard');
		}
		case 'typed': {
			return first;
		}
		case 'cleared': {
			const held = kept(state.highlight, rendered);
			if (held.kind === 'item' && brnComboboxSelectedKeys(state, context).includes(held.key)) {
				return brnListHighlightOf(rendered, held.key, 'none');
			}
			const selected = selectedHighlight(state, rendered, context);
			return selected.kind === 'item' ? selected : first;
		}
		case 'list':
		case 'listed': {
			const held = kept(state.highlight, rendered);
			return held.kind === 'item' ? held : first;
		}
	}
}

export function brnComboboxHighlightCommands<Key, Value, Cause>(
	before: BrnListHighlight<Key>,
	after: BrnListHighlight<Key>,
	clearedBy: BrnHighlightReason,
): readonly BrnComboboxCommand<Key, Value, Cause>[] {
	if (brnListSameHighlight(before, after) && brnSameIndex(before, after)) return [];
	switch (after.kind) {
		case 'none': {
			return [{ type: 'report-highlight', key: null, index: -1, reason: clearedBy }];
		}
		case 'item': {
			const report: BrnComboboxCommand<Key, Value, Cause> = {
				type: 'report-highlight',
				key: after.key,
				index: after.index,
				reason: after.reason,
			};
			return after.reason === 'pointer' ? [report] : [report, { type: 'scroll-into-view', key: after.key }];
		}
	}
}

function brnSameIndex<Key>(a: BrnListHighlight<Key>, b: BrnListHighlight<Key>): boolean {
	return a.kind !== 'item' || b.kind !== 'item' || a.index === b.index;
}
