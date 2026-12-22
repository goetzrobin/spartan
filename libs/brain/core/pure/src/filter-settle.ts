import { brnFilterQuery } from './filter-derived';
import { brnFilterMatched, brnFilterMatches, brnFilterRendered } from './filter-match';
import type {
	BrnFilterCommand,
	BrnFilterContext,
	BrnFilterHighlight,
	BrnFilterKeyResult,
	BrnFilterLive,
	BrnFilterState,
	BrnFilterStep,
} from './filter-model';
import type { BrnFilterEntry, BrnFilterResult } from './filter-types';
import type { BrnHighlightReason } from './highlight-reason';
import {
	BRN_LIST_NO_HIGHLIGHT as BRN_FILTER_NO_HIGHLIGHT,
	brnListAnchored as brnFilterAnchored,
	brnListHighlightAt as brnFilterHighlightAt,
	brnListHighlightHolds as brnFilterHighlightHolds,
	brnListHighlightIndex as brnFilterHighlightIndex,
	brnListNextIndex as brnFilterNextIndex,
	brnListSameHighlight as brnFilterSameHighlight,
} from './list-highlight';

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
	return (
		context.autoHighlight === 'always' ||
		(context.autoHighlight === true && brnFilterQuery(state, context.normalizeQuery) !== '')
	);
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
	clearedBy: BrnHighlightReason,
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

export type BrnFilterCause = 'opened' | 'query' | 'list';

function invalidated<Key>(previous: BrnFilterResult<Key>, keys: readonly Key[]): boolean {
	switch (previous.kind) {
		case 'unfiltered': {
			return true;
		}
		case 'matched': {
			return previous.keys.length !== keys.length || keys.some((key) => !previous.keys.includes(key));
		}
	}
}

function afterQuery<Key>(
	previous: BrnFilterResult<Key>,
	next: BrnFilterResult<Key>,
	query: string,
	highlight: BrnFilterHighlight<Key>,
): BrnFilterHighlight<Key> {
	switch (next.kind) {
		case 'unfiltered': {
			return query === '' ? BRN_FILTER_NO_HIGHLIGHT : highlight;
		}
		case 'matched': {
			return invalidated(previous, next.keys) ? BRN_FILTER_NO_HIGHLIGHT : highlight;
		}
	}
}

function afterList<Key>(
	previous: BrnFilterResult<Key>,
	next: BrnFilterResult<Key>,
	highlight: BrnFilterHighlight<Key>,
	first: BrnFilterHighlight<Key>,
	auto: boolean,
): BrnFilterHighlight<Key> {
	switch (next.kind) {
		case 'unfiltered': {
			return auto && highlight.kind === 'none' ? first : highlight;
		}
		case 'matched': {
			if (!invalidated(previous, next.keys)) return highlight;
			if (auto && next.keys.length > 0) return first;
			return previous.kind === 'matched' ? BRN_FILTER_NO_HIGHLIGHT : highlight;
		}
	}
}

function afterCause<Key>(
	cause: BrnFilterCause,
	previous: BrnFilterResult<Key>,
	next: BrnFilterResult<Key>,
	query: string,
	highlight: BrnFilterHighlight<Key>,
	first: BrnFilterHighlight<Key>,
	auto: boolean,
): BrnFilterHighlight<Key> {
	switch (cause) {
		case 'opened': {
			return auto ? first : BRN_FILTER_NO_HIGHLIGHT;
		}
		case 'query': {
			return auto ? first : afterQuery(previous, next, query, highlight);
		}
		case 'list': {
			return afterList(previous, next, highlight, first, auto);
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

function brnFilterFollowed<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	highlight: BrnFilterHighlight<Key>,
): BrnFilterHighlight<Key> | null {
	if (highlight.kind === 'none') return null;
	const index = rendered.findIndex((entry) => entry.key === highlight.key);
	return index === -1 ? null : { ...highlight, index };
}

export function brnFilterSettled<Key>(
	before: BrnFilterLive<Key>,
	changed: BrnFilterLive<Key>,
	context: BrnFilterContext,
	cause: BrnFilterCause,
	commands: readonly BrnFilterCommand<Key>[],
): BrnFilterStep<Key> {
	const query = brnFilterQuery(changed, context.normalizeQuery);
	const result = brnFilterMatches(changed.entries, query, changed.matching);
	const listed: BrnFilterLive<Key> = { ...changed, result };
	const rendered = brnFilterRendered(listed.entries, listed.result, context.limit);
	const renderedBefore = brnFilterRendered(before.entries, before.result, context.limit);
	const auto = brnFilterAutoHighlights(listed, context);
	const first = brnFilterFirstHighlight(rendered, context);
	const filtered = afterCause(cause, changed.result, result, query, highlightOf(changed), first, auto);
	const unmoved = sameOrder(renderedBefore, rendered) || brnFilterHighlightHolds(rendered, filtered);
	const fallback = auto ? first : BRN_FILTER_NO_HIGHLIGHT;
	const followed = context.highlightFollows === 'key' ? brnFilterFollowed(rendered, filtered) : null;
	const kept = unmoved ? filtered : (followed ?? fallback);
	const held = brnFilterHighlightHolds(rendered, kept) ? kept : BRN_FILTER_NO_HIGHLIGHT;
	const highlight =
		listed.kind === 'open' ? brnFilterAnchored(rendered, listed.anchor, held, context.skipDisabled) : held;
	return {
		state: withHighlight(listed, highlight),
		commands: [
			...commands,
			...released(before, result),
			...brnFilterHighlightCommands(highlightOf(before), highlight, 'none'),
		],
		result: BRN_FILTER_NO_KEY_RESULT,
	};
}

export function brnFilterCurrentIndex<Key>(state: BrnFilterLive<Key>): number {
	return brnFilterHighlightIndex(highlightOf(state));
}
