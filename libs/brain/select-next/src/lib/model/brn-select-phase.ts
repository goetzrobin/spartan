export type BrnSelectOpenPhase = { readonly kind: 'entering'; readonly opening: number } | { readonly kind: 'settled' };

export type BrnSelectReconcile =
	{ readonly kind: 'idle' } | { readonly kind: 'pending'; readonly from: 'empty' | 'items' };

export type BrnSelectInitial<Value> =
	{ readonly kind: 'unknown' } | { readonly kind: 'known'; readonly value: Value | null };
