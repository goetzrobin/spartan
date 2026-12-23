import type { BrnHighlightReason } from './highlight-reason';
import type { BrnSequenceMove } from './sequence-move';

export interface BrnListStop<Key> {
	readonly key: Key;
	readonly disabled: boolean;
}

export type BrnListHighlight<Key> =
	| { readonly kind: 'none' }
	| { readonly kind: 'item'; readonly key: Key; readonly index: number; readonly reason: BrnHighlightReason };

export type BrnListAnchor<Key> =
	| { readonly kind: 'none' }
	| { readonly kind: 'first' }
	| { readonly kind: 'last' }
	| { readonly kind: 'item'; readonly key: Key };

export interface BrnListStepOptions {
	readonly loopFocus: boolean;
	readonly allowEscape: boolean;
	readonly skipDisabled: boolean;
}

export const BRN_LIST_NO_HIGHLIGHT: { readonly kind: 'none' } = { kind: 'none' };

function reachable<Key>(rendered: readonly BrnListStop<Key>[], skipDisabled: boolean): readonly number[] {
	return rendered.flatMap((entry, index) => (skipDisabled && entry.disabled ? [] : [index]));
}

export function brnListHighlightAt<Key>(
	rendered: readonly BrnListStop<Key>[],
	index: number,
	reason: BrnHighlightReason,
): BrnListHighlight<Key> {
	const entry = rendered[index];
	return entry === undefined ? BRN_LIST_NO_HIGHLIGHT : { kind: 'item', key: entry.key, index, reason };
}

export function brnListHighlightOf<Key>(
	rendered: readonly BrnListStop<Key>[],
	key: Key,
	reason: BrnHighlightReason,
): BrnListHighlight<Key> {
	return brnListHighlightAt(
		rendered,
		rendered.findIndex((entry) => entry.key === key),
		reason,
	);
}

export function brnListHighlightIndex<Key>(highlight: BrnListHighlight<Key>): number {
	switch (highlight.kind) {
		case 'none': {
			return -1;
		}
		case 'item': {
			return highlight.index;
		}
	}
}

export function brnListHighlightHolds<Key>(
	rendered: readonly BrnListStop<Key>[],
	highlight: BrnListHighlight<Key>,
): boolean {
	switch (highlight.kind) {
		case 'none': {
			return false;
		}
		case 'item': {
			return rendered[highlight.index]?.key === highlight.key;
		}
	}
}

export function brnListNextIndex<Key>(
	rendered: readonly BrnListStop<Key>[],
	current: number,
	move: BrnSequenceMove,
	options: BrnListStepOptions,
): number {
	const stops = reachable(rendered, options.skipDisabled);
	const min = stops[0];
	const max = stops[stops.length - 1];
	if (min === undefined || max === undefined) return -1;
	switch (move) {
		case 'first': {
			return min;
		}
		case 'last': {
			return max;
		}
		case 'next': {
			if (current === -1) return min;
			const after = stops.find((index) => index > current);
			if (!options.loopFocus) return after ?? max;
			if (current >= max) return options.allowEscape ? -1 : min;
			return after ?? max;
		}
		case 'previous': {
			if (current === -1) return max;
			const before = stops.filter((index) => index < current).at(-1);
			if (!options.loopFocus) return before ?? min;
			if (current <= min) return options.allowEscape ? -1 : max;
			return before ?? min;
		}
	}
}

export function brnListPageIndex<Key>(
	rendered: readonly BrnListStop<Key>[],
	current: number,
	by: number,
	skipDisabled: boolean,
): number {
	const stops = reachable(rendered, skipDisabled);
	const target = Math.min(Math.max(current + by, 0), rendered.length - 1);
	const inward = by > 0 ? stops.filter((index) => index <= target).at(-1) : stops.find((index) => index >= target);
	return inward ?? (by > 0 ? stops[0] : stops.at(-1)) ?? -1;
}

export function brnListAnchored<Key>(
	rendered: readonly BrnListStop<Key>[],
	anchor: BrnListAnchor<Key>,
	current: BrnListHighlight<Key>,
	skipDisabled: boolean,
): BrnListHighlight<Key> {
	const options: BrnListStepOptions = { loopFocus: false, allowEscape: false, skipDisabled };
	switch (anchor.kind) {
		case 'none': {
			return current;
		}
		case 'first': {
			return brnListHighlightAt(rendered, brnListNextIndex(rendered, -1, 'first', options), 'keyboard');
		}
		case 'last': {
			return brnListHighlightAt(rendered, brnListNextIndex(rendered, -1, 'last', options), 'keyboard');
		}
		case 'item': {
			const found = brnListHighlightOf(rendered, anchor.key, 'none');
			return found.kind === 'none' ? current : found;
		}
	}
}

export function brnListSameHighlight<Key>(a: BrnListHighlight<Key>, b: BrnListHighlight<Key>): boolean {
	switch (a.kind) {
		case 'none': {
			return b.kind === 'none';
		}
		case 'item': {
			return b.kind === 'item' && a.key === b.key;
		}
	}
}
