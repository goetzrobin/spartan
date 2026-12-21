import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListAutoHighlights,
	brnListHighlightAt,
	brnListHighlightOf,
	brnListOpenHighlight,
} from '@spartan-ng/brain/core/pure';
import {
	BRN_AUTOCOMPLETE_OPENING_SETTLED,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEntry,
	type BrnAutocompleteEvent,
	type BrnAutocompleteHighlightOrigin,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteOpening,
	type BrnAutocompleteState,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import {
	brnAutocompleteHighlightCommands,
	brnAutocompleteOrdered,
	brnAutocompleteReindexOf,
	brnAutocompleteReindexed,
} from './brn-autocomplete-reindex';

export type BrnAutocompleteSettleCause = 'opened' | 'typed' | 'list' | 'listed' | 'joined' | 'ordered' | 'requeried';

export interface BrnAutocompleteSettle {
	readonly cause: BrnAutocompleteSettleCause;
	readonly opening: BrnOpenHighlight;
	readonly clearedBy: BrnHighlightReason;
	readonly movedBy: BrnAutocompleteMovedBy;
}

export type BrnAutocompleteMovedBy = 'user' | 'list';

export const BRN_AUTOCOMPLETE_LIST_SETTLE: BrnAutocompleteSettle = {
	cause: 'list',
	opening: 'none',
	clearedBy: 'none',
	movedBy: 'user',
};
const LISTED_SETTLE: BrnAutocompleteSettle = { cause: 'listed', opening: 'none', clearedBy: 'none', movedBy: 'list' };
const ORDERED_SETTLE: BrnAutocompleteSettle = { cause: 'ordered', opening: 'none', clearedBy: 'none', movedBy: 'list' };
const JOINED_SETTLE: BrnAutocompleteSettle = { cause: 'joined', opening: 'none', clearedBy: 'none', movedBy: 'list' };

type Entries<Key, Value> = readonly BrnAutocompleteEntry<Key, Value>[];

export function brnAutocompleteCompletes<Key, Value>(context: BrnAutocompleteContext<Key, Value>): boolean {
	switch (context.mode) {
		case 'inline':
		case 'both': {
			return !context.readOnly;
		}
		case 'list':
		case 'none': {
			return false;
		}
	}
}

export function brnAutocompleteFilters<Key, Value>(context: BrnAutocompleteContext<Key, Value>): boolean {
	switch (context.mode) {
		case 'list':
		case 'both': {
			return true;
		}
		case 'inline':
		case 'none': {
			return false;
		}
	}
}

export function brnAutocompleteRenderedOf<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): Entries<Key, Value> {
	const query = brnAutocompleteFilters(context) ? context.normalizeQuery(state.value) : '';
	return context.rendered(state.entries, query);
}

export function brnAutocompleteHighlightOf<Key, Value, Cause>(
	state: BrnAutocompleteState<Key, Value, Cause>,
): BrnListHighlight<Key> {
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

function kept<Key, Value>(highlight: BrnListHighlight<Key>, rendered: Entries<Key, Value>): BrnListHighlight<Key> {
	switch (highlight.kind) {
		case 'none': {
			return highlight;
		}
		case 'item': {
			return brnListHighlightOf(rendered, highlight.key, highlight.reason);
		}
	}
}

interface Placed<Key> {
	readonly highlight: BrnListHighlight<Key>;
	readonly origin: BrnAutocompleteHighlightOrigin;
}

function settledHighlight<Key, Value, Cause>(
	state: BrnAutocompleteOpen<Key, Value, Cause>,
	rendered: Entries<Key, Value>,
	cause: BrnAutocompleteSettleCause,
	opening: BrnOpenHighlight,
	context: BrnAutocompleteContext<Key, Value>,
): Placed<Key> {
	const query = context.normalizeQuery(state.value);
	const auto = brnListAutoHighlights(context.autoHighlight, state.typing === 'queried' ? query : '');
	const first: Placed<Key> = {
		highlight: auto ? brnListOpenHighlight(rendered, 'first', 'none') : BRN_LIST_NO_HIGHLIGHT,
		origin: 'auto',
	};
	const held: Placed<Key> = { highlight: kept(state.highlight, rendered), origin: state.origin };
	switch (cause) {
		case 'opened': {
			if (opening === 'none' || context.autoHighlight === 'off') return first;
			return { highlight: brnListOpenHighlight(rendered, opening, 'keyboard'), origin: 'user' };
		}
		case 'typed': {
			return query !== '' || context.autoHighlight !== 'when-filtered' ? first : held;
		}
		case 'list':
		case 'listed':
		case 'joined':
		case 'requeried': {
			return held.highlight.kind === 'item' ? held : first;
		}
		case 'ordered': {
			if (state.reindex.kind === 'requeried' && state.highlight.kind === 'item') {
				const at = brnListHighlightAt(rendered, state.highlight.index, state.highlight.reason);
				if (at.kind === 'item') return { highlight: at, origin: state.origin };
			}
			const automatic = state.origin === 'auto' && first.highlight.kind === 'item';
			return held.highlight.kind === 'item' && !automatic ? held : first;
		}
	}
}

function awaited<Key>(
	opening: BrnAutocompleteOpening,
	settle: BrnAutocompleteSettle,
	highlight: BrnListHighlight<Key>,
): BrnOpenHighlight | null {
	switch (opening.kind) {
		case 'awaiting-items': {
			return (settle.cause === 'listed' || settle.cause === 'joined') && highlight.kind === 'none' ? opening.at : null;
		}
		case 'settled': {
			return null;
		}
	}
}

function completionOf<Key, Value, Cause>(
	before: BrnListHighlight<Key>,
	after: BrnListHighlight<Key>,
	changed: BrnAutocompleteLive<Key, Value, Cause>,
	rendered: Entries<Key, Value>,
	clearedBy: BrnHighlightReason,
	context: BrnAutocompleteContext<Key, Value>,
): string {
	if (!brnAutocompleteCompletes(context)) return '';
	switch (after.kind) {
		case 'none': {
			return before.kind === 'none' || clearedBy === 'pointer' ? changed.completion : '';
		}
		case 'item': {
			if (after.reason === 'pointer') return changed.completion;
			if (before.kind === 'item' && before.key === after.key && changed.completion === '') return '';
			return rendered[after.index]?.label ?? changed.completion;
		}
	}
}

export function brnAutocompleteSettled<Key, Value, Cause>(
	before: BrnAutocompleteLive<Key, Value, Cause>,
	changed: BrnAutocompleteLive<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
	settle: BrnAutocompleteSettle,
	commands: readonly BrnAutocompleteCommand<Key, Cause>[] = [],
): BrnAutocompleteStep<Key, Value, Cause> {
	const rendered = brnAutocompleteRenderedOf(changed, context);
	const from = brnAutocompleteHighlightOf(before);
	const settled = ((): {
		readonly state: BrnAutocompleteLive<Key, Value, Cause>;
		readonly reportFrom: BrnListHighlight<Key> | null;
	} => {
		switch (changed.kind) {
			case 'closed': {
				return { state: changed, reportFrom: from };
			}
			case 'open': {
				const at = awaited(changed.opening, settle, changed.highlight);
				const cause = at === null ? settle.cause : 'opened';
				const opened = at ?? settle.opening;
				const { highlight, origin } = settledHighlight(changed, rendered, cause, opened, context);
				const opening: BrnAutocompleteOpening =
					cause === 'opened' && opened !== 'none' && context.autoHighlight !== 'off' && highlight.kind === 'none'
						? { kind: 'awaiting-items', at: opened }
						: BRN_AUTOCOMPLETE_OPENING_SETTLED;
				const completion = completionOf(from, highlight, changed, rendered, settle.clearedBy, context);
				const pending = brnAutocompleteReindexOf(before);
				const { reindex, reportFrom } = brnAutocompleteReindexed(pending, changed.reindex, from, highlight, cause);
				return { state: { ...changed, opening, highlight, origin, completion, reindex }, reportFrom };
			}
			case 'closing': {
				const highlight = kept(changed.highlight, rendered);
				return { state: { ...changed, highlight }, reportFrom: from };
			}
		}
	})();
	return brnAutocompleteStepped(settled.state, [
		...commands,
		...brnAutocompleteHighlightCommands<Key, Cause>(
			settled.reportFrom,
			brnAutocompleteHighlightOf(settled.state),
			settle,
		),
	]);
}

function placed<Key, Value>(
	entries: Entries<Key, Value>,
	entry: BrnAutocompleteEntry<Key, Value>,
	follows: (other: Key) => boolean,
): Entries<Key, Value> {
	const others = entries.filter((existing) => existing.key !== entry.key);
	const index = others.findIndex((existing) => !follows(existing.key));
	return index === -1 ? [...others, entry] : [...others.slice(0, index), entry, ...others.slice(index)];
}

export type BrnAutocompleteListEvent<Key, Value, Cause> = Extract<
	BrnAutocompleteEvent<Key, Value, Cause>,
	{ readonly type: 'item-added' | 'item-changed' | 'item-removed' | 'items-ordered' | 'matching-changed' }
>;

export function brnAutocompleteListed<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	event: BrnAutocompleteListEvent<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	switch (event.type) {
		case 'item-added': {
			const entries = placed(state.entries, event.entry, event.follows);
			return brnAutocompleteSettled(state, { ...state, entries }, context, JOINED_SETTLE);
		}
		case 'item-changed': {
			if (!state.entries.some((entry) => entry.key === event.entry.key)) return brnAutocompleteStepped(state);
			const entries = placed(state.entries, event.entry, event.follows);
			const relabelled = brnAutocompleteRelabelled({ ...state, entries }, event.entry, context);
			return brnAutocompleteSettled(state, relabelled, context, LISTED_SETTLE);
		}
		case 'item-removed': {
			if (!state.entries.some((entry) => entry.key === event.key)) return brnAutocompleteStepped(state);
			const entries = state.entries.filter((entry) => entry.key !== event.key);
			return brnAutocompleteSettled(state, { ...state, entries }, context, JOINED_SETTLE);
		}
		case 'items-ordered': {
			const entries = brnAutocompleteOrdered(state.entries, event.order);
			const pending = state.kind === 'open' && state.reindex.kind !== 'settled';
			if (!pending && entries.every((entry, index) => entry === state.entries[index]))
				return brnAutocompleteStepped(state);
			return brnAutocompleteSettled(state, { ...state, entries }, context, ORDERED_SETTLE);
		}
		case 'matching-changed': {
			return brnAutocompleteSettled(state, state, context, LISTED_SETTLE);
		}
	}
}

function brnAutocompleteRelabelled<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	entry: BrnAutocompleteEntry<Key, Value>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteLive<Key, Value, Cause> {
	const highlight = brnAutocompleteHighlightOf(state);
	const completing = brnAutocompleteCompletes(context) && state.completion !== '';
	if (!completing || highlight.kind !== 'item' || highlight.key !== entry.key) return state;
	return highlight.reason === 'pointer' ? state : { ...state, completion: entry.label };
}
