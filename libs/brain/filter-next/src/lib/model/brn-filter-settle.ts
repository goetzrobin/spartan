import { brnFilterQuery } from './brn-filter-derived';
import {
	BRN_FILTER_NO_HIGHLIGHT,
	brnFilterAnchored,
	brnFilterHighlightAt,
	brnFilterHighlightHolds,
	brnFilterHighlightIndex,
	brnFilterNextIndex,
	brnFilterSameHighlight,
} from './brn-filter-highlight';
import { brnFilterMatched, brnFilterMatches, brnFilterRendered } from './brn-filter-match';
import type {
	BrnFilterCommand,
	BrnFilterContext,
	BrnFilterEntry,
	BrnFilterHighlight,
	BrnFilterHighlightReason,
	BrnFilterKeyResult,
	BrnFilterLive,
	BrnFilterResult,
	BrnFilterState,
	BrnFilterStep,
} from './brn-filter-model';

export const BRN_FILTER_NO_KEY_RESULT: BrnFilterKeyResult = {
	action: null,
	preventDefault: false,
	stopPropagation: false,
};

export function brnFilterUnchanged<Key>(state: BrnFilterState<Key>): BrnFilterStep<Key> {
	return { state, commands: [], result: BRN_FILTER_NO_KEY_RESULT };
}

export function brnFilterAutoHighlights<Key>(state: BrnFilterLive<Key>, context: BrnFilterContext): boolean {
	if (state.kind !== 'open') return false;
	return context.autoHighlight === 'always' || (context.autoHighlight === true && brnFilterQuery(state) !== '');
}

export function brnFilterFirstHighlight<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	context: BrnFilterContext,
): BrnFilterHighlight<Key> {
	const index = brnFilterNextIndex(rendered, -1, 'first', {
		loopFocus: false,
		allowEscape: false,
		skipDisabled: context.skipDisabled,
	});
	return brnFilterHighlightAt(rendered, index, 'none');
}

export function brnFilterHighlightCommands<Key>(
	before: BrnFilterHighlight<Key>,
	after: BrnFilterHighlight<Key>,
	clearedBy: BrnFilterHighlightReason,
): readonly BrnFilterCommand<Key>[] {
	if (brnFilterSameHighlight(before, after)) return [];
	switch (after.kind) {
		case 'none': {
			return [{ type: 'report-highlight', key: null, index: -1, reason: clearedBy }];
		}
		case 'item': {
			const report: BrnFilterCommand<Key> = {
				type: 'report-highlight',
				key: after.key,
				index: after.index,
				reason: after.reason,
			};
			return after.reason === 'keyboard' ? [report, { type: 'scroll-into-view', key: after.key }] : [report];
		}
	}
}

interface Refiltered<Key> {
	readonly result: BrnFilterResult<Key>;
	readonly waiting: boolean;
	readonly queryChanged: boolean;
}

function refiltered<Key>(state: BrnFilterLive<Key>, context: BrnFilterContext): Refiltered<Key> {
	const query = brnFilterQuery(state);
	const queryChanged = state.filteredQuery !== null && state.filteredQuery !== query;
	const next = brnFilterMatches(state.entries, query, context.matching);
	const waiting = next.kind === 'matched' && state.result.kind === 'unfiltered' && state.entries.length === 0;
	return { result: waiting ? state.result : next, waiting, queryChanged };
}

function afterResult<Key>(
	previous: BrnFilterResult<Key>,
	next: Refiltered<Key>,
	query: string,
	highlight: BrnFilterHighlight<Key>,
	first: BrnFilterHighlight<Key>,
	auto: boolean,
): BrnFilterHighlight<Key> {
	if (next.waiting) return highlight;
	switch (next.result.kind) {
		case 'unfiltered': {
			if (auto && first.kind === 'item') return next.queryChanged || highlight.kind === 'none' ? first : highlight;
			return query === '' && next.queryChanged ? BRN_FILTER_NO_HIGHLIGHT : highlight;
		}
		case 'matched': {
			const keys = next.result.keys;
			const fresh = keys.some((key) => !brnFilterMatched(previous, key)) || previous.kind === 'unfiltered';
			const resized = previous.kind === 'matched' && previous.keys.length !== keys.length;
			if (fresh || resized) {
				if (auto && keys.length > 0) return first;
				return previous.kind === 'matched' || next.queryChanged ? BRN_FILTER_NO_HIGHLIGHT : highlight;
			}
			return auto && next.queryChanged && keys.length > 0 ? first : highlight;
		}
	}
}

function sameOrder<Key>(a: readonly BrnFilterEntry<Key>[], b: readonly BrnFilterEntry<Key>[]): boolean {
	return a.length === b.length && a.every((entry, index) => entry.key === b[index]?.key);
}

function released<Key>(before: BrnFilterLive<Key>, result: BrnFilterResult<Key>): readonly BrnFilterCommand<Key>[] {
	return before.entries
		.filter((entry) => entry.retained && brnFilterMatched(before.result, entry.key))
		.filter((entry) => !brnFilterMatched(result, entry.key))
		.map((entry) => ({ type: 'release-item', key: entry.key }));
}

function highlightOf<Key>(state: BrnFilterLive<Key>): BrnFilterHighlight<Key> {
	switch (state.kind) {
		case 'closed': {
			return BRN_FILTER_NO_HIGHLIGHT;
		}
		case 'open':
		case 'closing': {
			return state.highlight;
		}
	}
}

function withHighlight<Key>(state: BrnFilterLive<Key>, highlight: BrnFilterHighlight<Key>): BrnFilterLive<Key> {
	switch (state.kind) {
		case 'closed': {
			return state;
		}
		case 'open': {
			return { ...state, highlight };
		}
		case 'closing': {
			return { ...state, highlight };
		}
	}
}

export function brnFilterSettled<Key>(
	before: BrnFilterLive<Key>,
	changed: BrnFilterLive<Key>,
	context: BrnFilterContext,
	commands: readonly BrnFilterCommand<Key>[],
): BrnFilterStep<Key> {
	const query = brnFilterQuery(changed);
	const next = refiltered(changed, context);
	const listed: BrnFilterLive<Key> = { ...changed, result: next.result, filteredQuery: query };
	const rendered = brnFilterRendered(listed.entries, listed.result, context.limit);
	const renderedBefore = brnFilterRendered(before.entries, before.result, context.limit);
	const auto = brnFilterAutoHighlights(listed, context);
	const first = brnFilterFirstHighlight(rendered, context);
	const filtered = afterResult(changed.result, next, query, highlightOf(changed), first, auto);
	const unmoved = sameOrder(renderedBefore, rendered) || brnFilterHighlightHolds(rendered, filtered);
	const fallback = auto ? first : BRN_FILTER_NO_HIGHLIGHT;
	const kept = unmoved ? filtered : fallback;
	const held = brnFilterHighlightHolds(rendered, kept) ? kept : BRN_FILTER_NO_HIGHLIGHT;
	const highlight =
		listed.kind === 'open' ? brnFilterAnchored(rendered, listed.anchor, held, context.skipDisabled) : held;
	return {
		state: withHighlight(listed, highlight),
		commands: [
			...commands,
			...released(before, next.result),
			...brnFilterHighlightCommands(highlightOf(before), highlight, 'none'),
		],
		result: BRN_FILTER_NO_KEY_RESULT,
	};
}

export function brnFilterCurrentIndex<Key>(state: BrnFilterLive<Key>): number {
	return brnFilterHighlightIndex(highlightOf(state));
}
