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
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';

type Open<Key, Value> = BrnSelectOpen<Key, Value>;
type Commands<Key, Value, Cause> = readonly BrnSelectCommand<Key, Value, Cause>[];

export interface BrnSelectHighlighted<Key, Value, Cause> {
	readonly state: Open<Key, Value>;
	readonly commands: Commands<Key, Value, Cause>;
}

export function brnSelectHighlightCommands<Key, Value, Cause>(
	before: BrnListHighlight<Key>,
	after: BrnListHighlight<Key>,
	clearedBy: BrnHighlightReason,
	context: BrnSelectContext<Value>,
): Commands<Key, Value, Cause> {
	if (brnListSameHighlight(before, after)) return [];
	switch (after.kind) {
		case 'none': {
			const report: BrnSelectCommand<Key, Value, Cause> = {
				type: 'report-highlight',
				key: null,
				index: -1,
				reason: clearedBy,
			};
			return context.filterable ? [report] : [report, { type: 'focus-popup' }];
		}
		case 'item': {
			const report: BrnSelectCommand<Key, Value, Cause> = {
				type: 'report-highlight',
				key: after.key,
				index: after.index,
				reason: after.reason,
			};
			const scroll: Commands<Key, Value, Cause> =
				after.reason === 'keyboard' ? [{ type: 'scroll-into-view', key: after.key }] : [];
			const focus: Commands<Key, Value, Cause> = context.filterable
				? []
				: [{ type: 'focus-item', key: after.key, preventScroll: after.reason === 'pointer' }];
			return [report, ...scroll, ...focus];
		}
	}
}

export function brnSelectHighlightTo<Key, Value, Cause>(
	state: Open<Key, Value>,
	highlight: BrnListHighlight<Key>,
	clearedBy: BrnHighlightReason,
	context: BrnSelectContext<Value>,
): BrnSelectHighlighted<Key, Value, Cause> {
	return {
		state: { ...state, highlight, anchored: false },
		commands: brnSelectHighlightCommands(state.highlight, highlight, clearedBy, context),
	};
}

export function brnSelectUnhighlighted<Key, Value, Cause>(
	state: Open<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectHighlighted<Key, Value, Cause> {
	return brnSelectHighlightTo(state, BRN_LIST_NO_HIGHLIGHT, 'none', context);
}

export function brnSelectHighlightMoved<Key, Value, Cause>(
	state: Open<Key, Value>,
	move: BrnSequenceMove,
	context: BrnSelectContext<Value>,
): BrnSelectHighlighted<Key, Value, Cause> {
	const index = brnListNextIndex(state.entries, brnListHighlightIndex(state.highlight), move, {
		loopFocus: false,
		allowEscape: false,
		skipDisabled: false,
	});
	return brnSelectHighlightTo(state, brnListHighlightAt(state.entries, index, 'keyboard'), 'keyboard', context);
}

export function brnSelectAnchoredHighlight<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	current: BrnListHighlight<Key>,
	context: BrnSelectContext<Value>,
): BrnListHighlight<Key> {
	return brnListAnchored(state.entries, brnSelectOpenAnchor(state, context), current, false);
}

export function brnSelectRelistedHighlight<Key, Value>(
	state: Open<Key, Value>,
	entries: readonly BrnSelectEntry<Key, Value>[],
	context: BrnSelectContext<Value>,
): BrnListHighlight<Key> {
	const held =
		state.highlight.kind === 'item'
			? brnListHighlightOf(entries, state.highlight.key, state.highlight.reason)
			: BRN_LIST_NO_HIGHLIGHT;
	return state.anchored ? brnSelectAnchoredHighlight({ ...state, entries }, held, context) : held;
}

export function brnSelectItemHovered<Key, Value, Cause>(
	state: Open<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value, Cause>, { readonly type: 'item-hovered' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	if (!event.moved) return brnSelectStepped(state);
	const pointed: Open<Key, Value> = { ...state, modality: 'pointer' };
	if (!context.highlightItemOnHover) return brnSelectStepped(pointed);
	const target = brnListHighlightOf(pointed.entries, event.key, 'pointer');
	if (target.kind === 'none') return brnSelectStepped(pointed);
	const hovered = brnSelectHighlightTo<Key, Value, Cause>(pointed, target, 'pointer', context);
	return brnSelectStepped(hovered.state, hovered.commands);
}

export function brnSelectItemFocused<Key, Value, Cause>(
	state: Open<Key, Value>,
	key: Key,
): BrnSelectStep<Key, Value, Cause> {
	const target = brnListHighlightOf(state.entries, key, 'none');
	if (target.kind === 'none' || brnListSameHighlight(state.highlight, target)) return brnSelectIgnored(state);
	return brnSelectStepped({ ...state, highlight: target, anchored: false }, [
		{ type: 'report-highlight', key: target.key, index: target.index, reason: target.reason },
	]);
}

export function brnSelectItemsLeft<Key, Value, Cause>(
	state: Open<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value, Cause>, { readonly type: 'items-left' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	const clears =
		event.pointerType !== 'touch' &&
		event.to === 'outside' &&
		state.modality === 'pointer' &&
		context.highlightItemOnHover;
	if (!clears) return brnSelectStepped(state);
	const left = brnSelectHighlightTo<Key, Value, Cause>(state, BRN_LIST_NO_HIGHLIGHT, 'pointer', context);
	return brnSelectStepped(left.state, left.commands);
}
