import type { BrnHighlightReason, BrnListHighlight, BrnOpenHighlight } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import {
	type BrnComboboxSettleCause,
	brnComboboxHighlightCommands,
	brnComboboxSettledHighlight,
} from './brn-combobox-highlight';
import {
	BRN_COMBOBOX_OPENING_SETTLED,
	type BrnComboboxCommand,
	type BrnComboboxContext,
	type BrnComboboxEntry,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxOpening,
	type BrnComboboxState,
	type BrnComboboxStep,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxPicking } from './brn-combobox-pick';
import { brnComboboxLabelOf, brnComboboxRenderedOf, brnComboboxValueIsEmpty } from './brn-combobox-query';

export function brnComboboxHighlightOf<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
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

export interface BrnComboboxSettle {
	readonly cause: BrnComboboxSettleCause;
	readonly opening: BrnOpenHighlight;
	readonly clearedBy: BrnHighlightReason;
}

export const BRN_COMBOBOX_LIST_SETTLE: BrnComboboxSettle = { cause: 'list', opening: 'none', clearedBy: 'none' };

const BRN_COMBOBOX_LISTED_SETTLE: BrnComboboxSettle = { cause: 'listed', opening: 'none', clearedBy: 'none' };

function waitsForClear(cause: BrnComboboxSettleCause): boolean {
	switch (cause) {
		case 'list':
		case 'listed': {
			return true;
		}
		case 'opened':
		case 'typed':
		case 'rewritten':
		case 'cleared': {
			return false;
		}
	}
}

function awaitedOpening<Key>(
	opening: BrnComboboxOpening,
	settle: BrnComboboxSettle,
	highlight: BrnListHighlight<Key>,
): BrnOpenHighlight | null {
	switch (opening.kind) {
		case 'awaiting-items': {
			return settle.cause === 'listed' && highlight.kind === 'none' ? opening.at : null;
		}
		case 'awaiting-clear': {
			return waitsForClear(settle.cause) ? null : opening.at;
		}
		case 'settled': {
			return null;
		}
	}
}

function openingAfter<Key, Value, Cause>(
	{ opening, value }: BrnComboboxOpen<Key, Value, Cause>,
	highlight: BrnListHighlight<Key>,
	cause: BrnComboboxSettleCause,
	at: BrnOpenHighlight,
): BrnComboboxOpening {
	if (opening.kind === 'awaiting-clear' && waitsForClear(cause)) return opening;
	switch (cause) {
		case 'opened': {
			return highlight.kind === 'none' ? { kind: 'awaiting-items', at } : BRN_COMBOBOX_OPENING_SETTLED;
		}
		case 'cleared': {
			return highlight.kind === 'none' && !brnComboboxValueIsEmpty(value)
				? { kind: 'awaiting-items', at: 'none' }
				: BRN_COMBOBOX_OPENING_SETTLED;
		}
		case 'listed':
		case 'list':
		case 'rewritten':
		case 'typed': {
			return BRN_COMBOBOX_OPENING_SETTLED;
		}
	}
}

export function brnComboboxSettled<Key, Value, Cause>(
	before: BrnComboboxLive<Key, Value, Cause>,
	changed: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
	settle: BrnComboboxSettle,
	commands: readonly BrnComboboxCommand<Key, Value, Cause>[] = [],
): BrnComboboxStep<Key, Value, Cause> {
	const rendered = brnComboboxRenderedOf(changed, context);
	const settled = ((): BrnComboboxLive<Key, Value, Cause> => {
		switch (changed.kind) {
			case 'closed': {
				return changed;
			}
			case 'open': {
				const awaited = awaitedOpening(changed.opening, settle, changed.highlight);
				const cause = awaited === null ? settle.cause : 'opened';
				const at = awaited ?? settle.opening;
				const highlight = brnComboboxSettledHighlight(changed, rendered, cause, at, context);
				const opening = openingAfter(changed, highlight, cause, at);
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
	{
		readonly type:
			'item-added' | 'item-changed' | 'item-removed' | 'matching-changed' | 'collection-changed' | 'labels-changed';
	}
>;

export function brnComboboxListed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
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
		case 'collection-changed':
		case 'labels-changed': {
			const entries = state.entries.map(
				(entry) => event.entries.find((relabelled) => relabelled.key === entry.key) ?? entry,
			);
			const target = state.inputMode === 'mirrors-label' ? brnComboboxLabelOf(state.value, context) : state.inputValue;
			const relabelled: BrnComboboxLive<Key, Value, Cause> = { ...state, entries, inputValue: target };
			const commands: readonly BrnComboboxCommand<Key, Value, Cause>[] =
				target === state.inputValue
					? []
					: [{ type: 'propose-input-value', value: target, reason: 'none', typed: false, cause: null }];
			return brnComboboxSettled(state, relabelled, context, BRN_COMBOBOX_LISTED_SETTLE, commands);
		}
	}
}

export function brnComboboxListEnterPressed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.kind !== 'open' || state.highlight.kind !== 'item') {
		return brnComboboxUnchanged(state);
	}
	return brnComboboxPicking(state, state.highlight.key, cause);
}
