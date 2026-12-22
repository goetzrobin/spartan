import { BRN_LIST_NO_HIGHLIGHT, type BrnListHighlight } from '@spartan-ng/brain/core/pure';
import type { BrnAutocompleteHighlight, BrnAutocompleteHighlightOrigin } from './brn-autocomplete-model';

export function brnAutocompleteHighlightWith<Key>(
	highlight: BrnListHighlight<Key>,
	origin: BrnAutocompleteHighlightOrigin,
): BrnAutocompleteHighlight<Key> {
	switch (highlight.kind) {
		case 'none': {
			return BRN_LIST_NO_HIGHLIGHT;
		}
		case 'item': {
			return { kind: 'item', key: highlight.key, index: highlight.index, reason: highlight.reason, origin };
		}
	}
}
