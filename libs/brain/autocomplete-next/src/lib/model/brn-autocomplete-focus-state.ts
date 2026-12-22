import type { BrnAutocompleteHighlight } from './brn-autocomplete-model';

export type BrnAutocompleteBlurredTo = 'page' | 'window';

export type BrnAutocompleteFocus = 'inside' | 'outside';

export type BrnAutocompleteInlineFocus<Key> =
	| { readonly kind: 'inside' }
	| { readonly kind: 'window-away'; readonly left: BrnAutocompleteHighlight<Key> }
	| { readonly kind: 'outside'; readonly left: BrnAutocompleteHighlight<Key> };
