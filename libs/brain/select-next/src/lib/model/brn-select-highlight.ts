import type { BrnHighlightReason, BrnListHighlight, BrnSequenceMove } from '@spartan-ng/brain/core';
import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListAnchored,
	brnListHighlightAt,
	brnListHighlightIndex,
	brnListHighlightOf,
	brnListNextIndex,
	brnListSameHighlight,
} from '@spartan-ng/brain/core/pure';
import { brnSelectOpenAnchor } from './brn-select-derived';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectState,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';

type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;
type Commands<Key, Value, List, Mark, Part, Cause> = readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];

export interface BrnSelectHighlighted<Key, Value, List, Mark, Part, Cause> {
	readonly state: Open<Key, Value, List, Mark, Part>;
	readonly commands: Commands<Key, Value, List, Mark, Part, Cause>;
}

export function brnSelectHighlightCommands<Key, Value, List, Mark, Part, Cause>(
	before: BrnListHighlight<Key>,
	after: BrnListHighlight<Key>,
	clearedBy: BrnHighlightReason,
	context: BrnSelectContext<Value>,
): Commands<Key, Value, List, Mark, Part, Cause> {
	if (brnListSameHighlight(before, after)) return [];
	switch (after.kind) {
		case 'none': {
			const report: BrnSelectCommand<Key, Value, List, Mark, Part, Cause> = {
				type: 'report-highlight',
				key: null,
				index: -1,
				reason: clearedBy,
			};
			return context.filterable ? [report] : [report, { type: 'focus-popup' }];
		}
		case 'item': {
			const report: BrnSelectCommand<Key, Value, List, Mark, Part, Cause> = {
				type: 'report-highlight',
				key: after.key,
				index: after.index,
				reason: after.reason,
			};
			const scrolls = after.reason === 'keyboard' || (context.filterable && after.reason === 'none');
			const scroll: Commands<Key, Value, List, Mark, Part, Cause> = scrolls
				? [{ type: 'scroll-into-view', key: after.key }]
				: [];
			const focus: Commands<Key, Value, List, Mark, Part, Cause> = context.filterable
				? []
				: [{ type: 'focus-item', key: after.key, preventScroll: after.reason === 'pointer' }];
			return [report, ...scroll, ...focus];
		}
	}
}

export function brnSelectHighlightTo<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	highlight: BrnListHighlight<Key>,
	clearedBy: BrnHighlightReason,
	context: BrnSelectContext<Value>,
): BrnSelectHighlighted<Key, Value, List, Mark, Part, Cause> {
	return {
		state: { ...state, highlight, anchored: false },
		commands: brnSelectHighlightCommands(state.highlight, highlight, clearedBy, context),
	};
}

export function brnSelectUnhighlighted<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectHighlighted<Key, Value, List, Mark, Part, Cause> {
	return brnSelectHighlightTo(state, BRN_LIST_NO_HIGHLIGHT, 'none', context);
}

export function brnSelectHighlightMoved<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	move: BrnSequenceMove,
	context: BrnSelectContext<Value>,
): BrnSelectHighlighted<Key, Value, List, Mark, Part, Cause> {
	const index = brnListNextIndex(state.entries, brnListHighlightIndex(state.highlight), move, {
		loopFocus: false,
		allowEscape: false,
		skipDisabled: false,
	});
	return brnSelectHighlightTo(state, brnListHighlightAt(state.entries, index, 'keyboard'), 'keyboard', context);
}

export function brnSelectAnchoredHighlight<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	current: BrnListHighlight<Key>,
	context: BrnSelectContext<Value>,
): BrnListHighlight<Key> {
	const anchored = brnListAnchored(state.entries, brnSelectOpenAnchor(state, context), current, true);
	if (anchored.kind === 'none') return anchored;
	if (current.kind === 'item' && current.key === anchored.key) return { ...anchored, reason: current.reason };
	return { ...anchored, reason: 'none' };
}

export function brnSelectRelistedHighlight<Key, Value, List, Mark, Part>(
	state: Open<Key, Value, List, Mark, Part>,
	entries: readonly BrnSelectEntry<Key, Value>[],
	context: BrnSelectContext<Value>,
): BrnListHighlight<Key> {
	const held =
		state.highlight.kind === 'item'
			? brnListHighlightOf(entries, state.highlight.key, state.highlight.reason)
			: BRN_LIST_NO_HIGHLIGHT;
	return state.anchored ? brnSelectAnchoredHighlight({ ...state, entries }, held, context) : held;
}

export function brnSelectOpenHighlightIndex<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): number {
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'destroyed': {
			return -1;
		}
		case 'open': {
			return brnListHighlightIndex(state.highlight);
		}
	}
}

export function brnSelectTabbableKey<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): Key | null {
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'destroyed': {
			return null;
		}
		case 'open': {
			return state.highlight.kind === 'item' ? state.highlight.key : null;
		}
	}
}

export function brnSelectFocusVisibleKey<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): Key | null {
	switch (state.kind) {
		case 'closed':
		case 'closing':
		case 'destroyed': {
			return null;
		}
		case 'open': {
			return state.highlight.kind === 'item' && state.highlight.reason === 'keyboard' ? state.highlight.key : null;
		}
	}
}

export function brnSelectClosingHighlight<Key, Value, List, Mark, Part, Cause>(
	state: Extract<BrnSelectLive<Key, Value, List, Mark, Part>, { readonly kind: 'closing' }>,
	entries: readonly BrnSelectEntry<Key, Value>[],
): {
	readonly highlight: BrnListHighlight<Key>;
	readonly commands: Commands<Key, Value, List, Mark, Part, Cause>;
} {
	const before = state.highlight;
	if (before.kind === 'none') return { highlight: before, commands: [] };
	const highlight = brnListHighlightOf(entries, before.key, before.reason);
	return highlight.kind === 'none'
		? { highlight, commands: [{ type: 'report-highlight', key: null, index: -1, reason: 'none' }] }
		: { highlight, commands: [] };
}

export function brnSelectItemHovered<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'item-hovered' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (!event.moved) return brnSelectStepped(state);
	const pointed: Open<Key, Value, List, Mark, Part> = { ...state, modality: 'pointer' };
	if (!context.highlightItemOnHover) return brnSelectStepped(pointed);
	const target = brnListHighlightOf(pointed.entries, event.key, 'pointer');
	if (target.kind === 'none') return brnSelectStepped(pointed);
	const hovered = brnSelectHighlightTo<Key, Value, List, Mark, Part, Cause>(pointed, target, 'pointer', context);
	return brnSelectStepped(hovered.state, hovered.commands);
}

export function brnSelectItemFocused<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	key: Key,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const target = brnListHighlightOf(state.entries, key, 'none');
	if (target.kind === 'none' || brnListSameHighlight(state.highlight, target)) return brnSelectIgnored(state);
	return brnSelectStepped({ ...state, highlight: target, anchored: false }, [
		{ type: 'report-highlight', key: target.key, index: target.index, reason: target.reason },
	]);
}

export function brnSelectItemsLeft<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'items-left' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const clears =
		event.pointerType !== 'touch' &&
		event.to === 'outside' &&
		state.modality === 'pointer' &&
		context.highlightItemOnHover;
	if (!clears) return brnSelectStepped(state);
	const left = brnSelectHighlightTo<Key, Value, List, Mark, Part, Cause>(
		state,
		BRN_LIST_NO_HIGHLIGHT,
		'pointer',
		context,
	);
	return brnSelectStepped(left.state, left.commands);
}
