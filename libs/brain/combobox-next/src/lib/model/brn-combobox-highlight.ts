import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListAutoHighlights,
	brnListHighlightCommands,
	brnListHighlightOf,
	brnListOpenHighlight,
} from '@spartan-ng/brain/core/pure';
import type {
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxLive,
	BrnComboboxOpen,
} from './brn-combobox-model';
import { brnComboboxFilterQuery, brnComboboxSelectedKeys, brnComboboxValueIsEmpty } from './brn-combobox-query';

export type BrnComboboxSettleCause = 'opened' | 'typed' | 'list' | 'listed' | 'rewritten' | 'cleared';

type Rendered<Key, Value> = readonly BrnComboboxEntry<Key, Value>[];

function selectedHighlight<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	rendered: Rendered<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnListHighlight<Key> {
	const selected = brnComboboxSelectedKeys(state, context)[0];
	return selected === undefined ? BRN_LIST_NO_HIGHLIGHT : brnListHighlightOf(rendered, selected, 'none');
}

function autoHighlights<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
) {
	const query = state.typing === 'asks-highlight' ? brnComboboxFilterQuery(state, context) : '';
	return brnListAutoHighlights(context.autoHighlight, query);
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

export function brnComboboxSettledHighlight<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	rendered: Rendered<Key, Value>,
	cause: BrnComboboxSettleCause,
	opening: BrnOpenHighlight,
	context: BrnComboboxContext<Key, Value>,
): BrnListHighlight<Key> {
	const auto = autoHighlights(state, context);
	const first = auto ? brnListOpenHighlight(rendered, 'first', 'none') : BRN_LIST_NO_HIGHLIGHT;
	switch (cause) {
		case 'opened': {
			if (opening === 'none' && auto && state.typing === 'asks-highlight') return first;
			const selected = selectedHighlight(state, rendered, context);
			if (selected.kind === 'item') return selected;
			return opening === 'none' ? first : brnListOpenHighlight(rendered, opening, 'keyboard');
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
			if (selected.kind === 'item') return selected;
			if (!brnComboboxValueIsEmpty(state.value)) return first;
			return context.autoHighlight !== 'off' && held.kind === 'item' ? held : first;
		}
		case 'list':
		case 'listed':
		case 'rewritten': {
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
	return brnListHighlightCommands(before, after, clearedBy);
}
