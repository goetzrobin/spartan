import type { BrnHighlightReason } from './highlight-reason';
import {
	BRN_LIST_NO_HIGHLIGHT,
	type BrnListHighlight,
	type BrnListStop,
	brnListHighlightAt,
	brnListNextIndex,
	brnListSameHighlight,
} from './list-highlight';
import type { BrnOpenHighlight } from './open-highlight';

export type BrnListHighlightCommand<Key> =
	| {
			readonly type: 'report-highlight';
			readonly key: Key | null;
			readonly index: number;
			readonly reason: BrnHighlightReason;
	  }
	| { readonly type: 'scroll-into-view'; readonly key: Key };

export function brnListOpenHighlight<Key>(
	rendered: readonly BrnListStop<Key>[],
	at: BrnOpenHighlight,
	reason: BrnHighlightReason,
): BrnListHighlight<Key> {
	const options = { loopFocus: false, allowEscape: false, skipDisabled: true };
	switch (at) {
		case 'first':
		case 'last': {
			return brnListHighlightAt<Key>(rendered, brnListNextIndex(rendered, -1, at, options), reason);
		}
		case 'none': {
			return BRN_LIST_NO_HIGHLIGHT;
		}
	}
}

function sameIndex<Key>(a: BrnListHighlight<Key>, b: BrnListHighlight<Key>): boolean {
	return a.kind !== 'item' || b.kind !== 'item' || a.index === b.index;
}

export function brnListHighlightCommands<Key>(
	before: BrnListHighlight<Key>,
	after: BrnListHighlight<Key>,
	clearedBy: BrnHighlightReason,
): readonly BrnListHighlightCommand<Key>[] {
	if (brnListSameHighlight(before, after) && sameIndex(before, after)) return [];
	switch (after.kind) {
		case 'none': {
			return [{ type: 'report-highlight', key: null, index: -1, reason: clearedBy }];
		}
		case 'item': {
			const report: BrnListHighlightCommand<Key> = {
				type: 'report-highlight',
				key: after.key,
				index: after.index,
				reason: after.reason,
			};
			return after.reason === 'pointer' ? [report] : [report, { type: 'scroll-into-view', key: after.key }];
		}
	}
}
