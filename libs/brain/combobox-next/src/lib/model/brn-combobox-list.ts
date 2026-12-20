import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import {
	type BrnComboboxSettleCause,
	brnComboboxHighlightCommands,
	brnComboboxSettledHighlight,
} from './brn-combobox-highlight';
import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEntry,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxOpening,
	type BrnComboboxState,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxLabelOf, brnComboboxRenderedOf } from './brn-combobox-query';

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

const BRN_COMBOBOX_LISTED_SETTLE: BrnComboboxSettle = { cause: 'listed', opening: 'none', clearedBy: 'none' };

function awaitedOpening<Key>(
	opening: BrnComboboxOpening,
	settle: BrnComboboxSettle,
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

export function brnComboboxSettled<Key, Value, Cause>(
	before: BrnComboboxLive<Key, Value>,
	changed: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
	settle: BrnComboboxSettle,
	commands: readonly BrnComboboxCommand<Key, Value, Cause>[] = [],
): BrnComboboxStep<Key, Value, Cause> {
	const rendered = brnComboboxRenderedOf(changed, context);
	const settled = ((): BrnComboboxLive<Key, Value> => {
		switch (changed.kind) {
			case 'closed': {
				return changed;
			}
			case 'open': {
				const awaited = awaitedOpening(changed.opening, settle, changed.highlight);
				const cause = awaited === null ? settle.cause : 'opened';
				const at = awaited ?? settle.opening;
				const highlight = brnComboboxSettledHighlight(changed, rendered, cause, at, context);
				const opening: BrnComboboxOpening =
					cause === 'opened' && highlight.kind === 'none'
						? { kind: 'awaiting-items', at }
						: BRN_COMBOBOX_OPENING_SETTLED;
				return { ...changed, opening, highlight };
			}
			case 'closing': {
				const held =
					changed.highlight.kind === 'item'
						? brnListHighlightOf(rendered, changed.highlight.key, 'none')
						: BRN_LIST_NO_HIGHLIGHT;
				return { ...changed, highlight: held };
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
	{ readonly type: 'item-added' | 'item-changed' | 'item-removed' | 'matching-changed' | 'labels-changed' }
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
				BRN_COMBOBOX_LISTED_SETTLE,
			);
		}
		case 'item-changed': {
			if (!state.entries.some((entry) => entry.key === event.entry.key)) return brnComboboxUnchanged(state);
			return brnComboboxSettled(
				state,
				{ ...state, entries: placed(state.entries, event.entry, event.follows) },
				context,
				BRN_COMBOBOX_LISTED_SETTLE,
			);
		}
		case 'item-removed': {
			if (!state.entries.some((entry) => entry.key === event.key)) return brnComboboxUnchanged(state);
			const entries = state.entries.filter((entry) => entry.key !== event.key);
			return brnComboboxSettled(state, { ...state, entries }, context, BRN_COMBOBOX_LISTED_SETTLE);
		}
		case 'matching-changed': {
			return brnComboboxSettled(state, state, context, BRN_COMBOBOX_LISTED_SETTLE);
		}
		case 'labels-changed': {
			const entries = state.entries.map(
				(entry) => event.entries.find((relabelled) => relabelled.key === entry.key) ?? entry,
			);
			const target = brnComboboxSyncedLabel({ ...state, entries }, context);
			const relabelled: BrnComboboxLive<Key, Value> = { ...state, entries, inputValue: target };
			const commands: readonly BrnComboboxCommand<Key, Value, Cause>[] =
				target === state.inputValue
					? []
					: [{ type: 'propose-input-value', value: target, reason: 'none', typed: false, cause: null }];
			return brnComboboxSettled(state, relabelled, context, BRN_COMBOBOX_LISTED_SETTLE, commands);
		}
	}
}

function brnComboboxSyncedLabel<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): string {
	const mirrors = state.value.kind === 'single' && state.inputPlacement === 'beside-trigger' && state.query === 'label';
	return mirrors && !context.inputValueSeeded ? brnComboboxLabelOf(state.value, context) : state.inputValue;
}

export function brnComboboxListEnterPressed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.kind !== 'open' || state.highlight.kind !== 'item') {
		return brnComboboxUnchanged(state);
	}
	return brnComboboxStepped(state, [{ type: 'click-item', key: state.highlight.key }], BRN_COMBOBOX_CONSUMED);
}
