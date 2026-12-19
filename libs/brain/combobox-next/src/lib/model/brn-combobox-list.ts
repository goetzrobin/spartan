import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import {
	type BrnComboboxSettleCause,
	brnComboboxHighlightCommands,
	brnComboboxSettledHighlight,
} from './brn-combobox-highlight';
import {
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEntry,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxState,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxMatched, brnComboboxRendered } from './brn-combobox-query';

export function brnComboboxHighlightOf<Key, Value>(state: BrnComboboxState<Key, Value>): BrnListHighlight<Key> {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return state.highlight;
		}
		case 'closed':
		case 'destroyed': {
			return BRN_LIST_NO_HIGHLIGHT;
		}
	}
}

export interface BrnComboboxSettle {
	readonly cause: BrnComboboxSettleCause;
	readonly opening: BrnOpenHighlight;
	readonly clearedBy: BrnHighlightReason;
}

export const BRN_COMBOBOX_LIST_SETTLE: BrnComboboxSettle = { cause: 'list', opening: 'none', clearedBy: 'none' };

export function brnComboboxSettled<Key, Value, Cause>(
	before: BrnComboboxLive<Key, Value>,
	changed: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
	settle: BrnComboboxSettle,
	commands: readonly BrnComboboxCommand<Key, Value, Cause>[] = [],
): BrnComboboxStep<Key, Value, Cause> {
	const result = brnComboboxMatched(changed, context);
	const rendered = brnComboboxRendered(changed.entries, result, context.limit);
	const settled = ((): BrnComboboxLive<Key, Value> => {
		switch (changed.kind) {
			case 'closed': {
				return { ...changed, result };
			}
			case 'open': {
				const listed = { ...changed, result };
				return {
					...listed,
					highlight: brnComboboxSettledHighlight(listed, rendered, settle.cause, settle.opening, context),
				};
			}
			case 'closing': {
				const held =
					changed.highlight.kind === 'item'
						? brnListHighlightOf(rendered, changed.highlight.key, 'none')
						: BRN_LIST_NO_HIGHLIGHT;
				return { ...changed, result, highlight: held };
			}
		}
	})();
	return brnComboboxStepped(settled, [
		...commands,
		...brnComboboxHighlightCommands<Key, Value, Cause>(
			brnComboboxHighlightOf(before),
			brnComboboxHighlightOf(settled),
			settle.clearedBy,
		),
	]);
}

function placed<Key, Value>(
	entries: readonly BrnComboboxEntry<Key, Value>[],
	entry: BrnComboboxEntry<Key, Value>,
	follows: (other: Key) => boolean,
): readonly BrnComboboxEntry<Key, Value>[] {
	const others = entries.filter((existing) => existing.key !== entry.key);
	const index = others.findIndex((existing) => !follows(existing.key));
	return index === -1 ? [...others, entry] : [...others.slice(0, index), entry, ...others.slice(index)];
}

export type BrnComboboxListEvent<Key, Value, Cause> = Extract<
	BrnComboboxEvent<Key, Value, Cause>,
	{ readonly type: 'item-added' | 'item-changed' | 'item-removed' | 'matching-changed' }
>;

export function brnComboboxListed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
	event: BrnComboboxListEvent<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	switch (event.type) {
		case 'item-added': {
			return brnComboboxSettled(
				state,
				{ ...state, entries: placed(state.entries, event.entry, event.follows) },
				context,
				BRN_COMBOBOX_LIST_SETTLE,
			);
		}
		case 'item-changed': {
			if (!state.entries.some((entry) => entry.key === event.entry.key)) return brnComboboxUnchanged(state);
			return brnComboboxSettled(
				state,
				{ ...state, entries: placed(state.entries, event.entry, event.follows) },
				context,
				BRN_COMBOBOX_LIST_SETTLE,
			);
		}
		case 'item-removed': {
			if (!state.entries.some((entry) => entry.key === event.key)) return brnComboboxUnchanged(state);
			const entries = state.entries.filter((entry) => entry.key !== event.key);
			return brnComboboxSettled(state, { ...state, entries }, context, BRN_COMBOBOX_LIST_SETTLE);
		}
		case 'matching-changed': {
			return brnComboboxSettled(state, state, context, BRN_COMBOBOX_LIST_SETTLE);
		}
	}
}
