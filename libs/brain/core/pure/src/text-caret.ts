export type BrnTextCaret =
	| { readonly kind: 'none' }
	| { readonly kind: 'field'; readonly start: number | null; readonly end: number | null; readonly length: number };
