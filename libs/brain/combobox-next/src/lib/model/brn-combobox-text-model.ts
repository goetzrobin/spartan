export type BrnComboboxQueryEdit = 'untouched' | 'changed';
export interface BrnComboboxLeftText {
	readonly kind: 'left';
	readonly query: string;
	readonly text: string;
}
export type BrnComboboxClosingText =
	| { readonly kind: 'untouched'; readonly query: string }
	| BrnComboboxLeftText
	| { readonly kind: 'asking'; readonly left: BrnComboboxLeftText }
	| { readonly kind: 'released'; readonly query: BrnComboboxQueryEdit };
export type BrnComboboxGivenInput = { readonly kind: 'own' } | { readonly kind: 'given'; readonly value: string };
export type BrnComboboxTyping = 'none' | 'typed' | 'asks-highlight';
