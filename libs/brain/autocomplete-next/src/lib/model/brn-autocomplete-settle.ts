import type { BrnHighlightReason, BrnOpenHighlight } from '@spartan-ng/brain/core';

export type BrnAutocompleteSettleCause = 'opened' | 'typed' | 'list' | 'listed' | 'joined' | 'ordered' | 'requeried';

export interface BrnAutocompleteSettle {
	readonly cause: BrnAutocompleteSettleCause;
	readonly opening: BrnOpenHighlight;
	readonly clearedBy: BrnHighlightReason;
	readonly movedBy: BrnAutocompleteMovedBy;
}

export type BrnAutocompleteMovedBy = 'user' | 'list';

export const BRN_AUTOCOMPLETE_LIST_SETTLE: BrnAutocompleteSettle = {
	cause: 'list',
	opening: 'none',
	clearedBy: 'none',
	movedBy: 'user',
};
export const BRN_AUTOCOMPLETE_LISTED_SETTLE: BrnAutocompleteSettle = {
	cause: 'listed',
	opening: 'none',
	clearedBy: 'none',
	movedBy: 'list',
};
export const BRN_AUTOCOMPLETE_ORDERED_SETTLE: BrnAutocompleteSettle = {
	cause: 'ordered',
	opening: 'none',
	clearedBy: 'none',
	movedBy: 'list',
};
export const BRN_AUTOCOMPLETE_JOINED_SETTLE: BrnAutocompleteSettle = {
	cause: 'joined',
	opening: 'none',
	clearedBy: 'none',
	movedBy: 'list',
};
