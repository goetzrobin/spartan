import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListAutoHighlights,
	brnListHighlightCommands,
	brnListHighlightOf,
	brnListOpenHighlight,
} from '@spartan-ng/brain/core/pure';
import {
	BRN_AUTOCOMPLETE_OPENING_SETTLED,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteEntry,
	type BrnAutocompleteEvent,
	type BrnAutocompleteLive,
	type BrnAutocompleteOpen,
	type BrnAutocompleteOpening,
	type BrnAutocompleteState,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';

export type BrnAutocompleteSettleCause = 'opened' | 'typed' | 'list' | 'listed' | 'ordered';

export interface BrnAutocompleteSettle {
	readonly cause: BrnAutocompleteSettleCause;
	readonly opening: BrnOpenHighlight;
	readonly clearedBy: BrnHighlightReason;
}

export const BRN_AUTOCOMPLETE_LIST_SETTLE: BrnAutocompleteSettle = {
	cause: 'list',
	opening: 'none',
	clearedBy: 'none',
};
const LISTED_SETTLE: BrnAutocompleteSettle = { cause: 'listed', opening: 'none', clearedBy: 'none' };
const ORDERED_SETTLE: BrnAutocompleteSettle = { cause: 'ordered', opening: 'none', clearedBy: 'none' };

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

function settledHighlight<Key, Value, Cause>(
	state: BrnAutocompleteOpen<Key, Value, Cause>,
	rendered: Entries<Key, Value>,
	cause: BrnAutocompleteSettleCause,
	opening: BrnOpenHighlight,
	context: BrnAutocompleteContext<Key, Value>,
): BrnListHighlight<Key> {
	const query = context.normalizeQuery(state.value);
	const auto = brnListAutoHighlights(context.autoHighlight, state.typing === 'queried' ? query : '');
	const first = auto ? brnListOpenHighlight(rendered, 'first', 'none') : BRN_LIST_NO_HIGHLIGHT;
	switch (cause) {
		case 'opened': {
			if (opening === 'none' || context.autoHighlight === 'off') return first;
			return brnListOpenHighlight(rendered, opening, 'keyboard');
		}
		case 'typed': {
			if (query !== '' || context.autoHighlight !== 'when-filtered') return first;
			return kept(state.highlight, rendered);
		}
		case 'list':
		case 'listed': {
			const held = kept(state.highlight, rendered);
			return held.kind === 'item' ? held : first;
		}
		case 'ordered': {
			const automatic = state.highlight.kind === 'item' && state.highlight.reason === 'none';
			const held = kept(state.highlight, rendered);
			return held.kind === 'item' && !(automatic && first.kind === 'item') ? held : first;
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
			return settle.cause === 'listed' && highlight.kind === 'none' ? opening.at : null;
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

function listDriven(cause: BrnAutocompleteSettleCause): boolean {
	switch (cause) {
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

function highlightCommands<Key, Cause>(
	from: BrnListHighlight<Key>,
	to: BrnListHighlight<Key>,
	settle: BrnAutocompleteSettle,
): readonly BrnAutocompleteCommand<Key, Cause>[] {
	const commands = brnListHighlightCommands(from, to, settle.clearedBy);
	const kept = from.kind === 'item' && to.kind === 'item' && from.key === to.key;
	if (!listDriven(settle.cause) || !kept) return commands;
	return commands.map((command) => (command.type === 'report-highlight' ? { ...command, reason: 'none' } : command));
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
	const settled = ((): BrnAutocompleteLive<Key, Value, Cause> => {
		switch (changed.kind) {
			case 'closed': {
				return changed;
			}
			case 'open': {
				const at = awaited(changed.opening, settle, changed.highlight);
				const cause = at === null ? settle.cause : 'opened';
				const opened = at ?? settle.opening;
				const highlight = settledHighlight(changed, rendered, cause, opened, context);
				const opening: BrnAutocompleteOpening =
					cause === 'opened' && opened !== 'none' && context.autoHighlight !== 'off' && highlight.kind === 'none'
						? { kind: 'awaiting-items', at: opened }
						: BRN_AUTOCOMPLETE_OPENING_SETTLED;
				const completion = completionOf(from, highlight, changed, rendered, settle.clearedBy, context);
				return { ...changed, opening, highlight, completion };
			}
			case 'closing': {
				const highlight = kept(changed.highlight, rendered);
				return { ...changed, highlight };
			}
		}
	})();
	return brnAutocompleteStepped(settled, [
		...commands,
		...highlightCommands<Key, Cause>(from, brnAutocompleteHighlightOf(settled), settle),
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

function ordered<Key, Value>(entries: Entries<Key, Value>, order: readonly Key[]): Entries<Key, Value> {
	const rank = (entry: BrnAutocompleteEntry<Key, Value>): number => {
		const index = order.indexOf(entry.key);
		return index === -1 ? order.length : index;
	};
	return [...entries].sort((a, b) => rank(a) - rank(b));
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
			return brnAutocompleteSettled(state, { ...state, entries }, context, LISTED_SETTLE);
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
			return brnAutocompleteSettled(state, { ...state, entries }, context, LISTED_SETTLE);
		}
		case 'items-ordered': {
			const entries = ordered(state.entries, event.order);
			if (entries.every((entry, index) => entry === state.entries[index])) return brnAutocompleteStepped(state);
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
