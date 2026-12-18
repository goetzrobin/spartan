import type { BrnSequenceMove } from '@spartan-ng/brain/core';
import type { BrnFilterAnchor, BrnFilterEntry, BrnFilterHighlight, BrnFilterHighlightReason } from './brn-filter-model';

export const BRN_FILTER_NO_HIGHLIGHT: { readonly kind: 'none' } = { kind: 'none' };

export interface BrnFilterStepOptions {
	readonly loopFocus: boolean;
	readonly allowEscape: boolean;
	readonly skipDisabled: boolean;
}

function reachable<Key>(rendered: readonly BrnFilterEntry<Key>[], skipDisabled: boolean): readonly number[] {
	return rendered.flatMap((entry, index) => (skipDisabled && entry.disabled ? [] : [index]));
}

export function brnFilterHighlightAt<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	index: number,
	reason: BrnFilterHighlightReason,
): BrnFilterHighlight<Key> {
	const entry = rendered[index];
	return entry === undefined ? BRN_FILTER_NO_HIGHLIGHT : { kind: 'item', key: entry.key, index, reason };
}

export function brnFilterHighlightOf<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	key: Key,
	reason: BrnFilterHighlightReason,
): BrnFilterHighlight<Key> {
	return brnFilterHighlightAt(
		rendered,
		rendered.findIndex((entry) => entry.key === key),
		reason,
	);
}

export function brnFilterHighlightIndex<Key>(highlight: BrnFilterHighlight<Key>): number {
	switch (highlight.kind) {
		case 'none': {
			return -1;
		}
		case 'item': {
			return highlight.index;
		}
	}
}

export function brnFilterHighlightHolds<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	highlight: BrnFilterHighlight<Key>,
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

export function brnFilterNextIndex<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	current: number,
	move: BrnSequenceMove,
	options: BrnFilterStepOptions,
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

export function brnFilterAnchored<Key>(
	rendered: readonly BrnFilterEntry<Key>[],
	anchor: BrnFilterAnchor<Key>,
	current: BrnFilterHighlight<Key>,
	skipDisabled: boolean,
): BrnFilterHighlight<Key> {
	const options: BrnFilterStepOptions = { loopFocus: false, allowEscape: false, skipDisabled };
	switch (anchor.kind) {
		case 'none': {
			return current;
		}
		case 'first': {
			return brnFilterHighlightAt(rendered, brnFilterNextIndex(rendered, -1, 'first', options), 'keyboard');
		}
		case 'last': {
			return brnFilterHighlightAt(rendered, brnFilterNextIndex(rendered, -1, 'last', options), 'keyboard');
		}
		case 'item': {
			const found = brnFilterHighlightOf(rendered, anchor.key, 'none');
			return found.kind === 'none' ? current : found;
		}
	}
}

export function brnFilterSameHighlight<Key>(a: BrnFilterHighlight<Key>, b: BrnFilterHighlight<Key>): boolean {
	switch (a.kind) {
		case 'none': {
			return b.kind === 'none';
		}
		case 'item': {
			return b.kind === 'item' && a.key === b.key;
		}
	}
}
