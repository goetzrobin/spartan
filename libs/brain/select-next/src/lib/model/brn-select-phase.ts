export type BrnSelectOpenPhase = { readonly kind: 'entering'; readonly opening: number } | { readonly kind: 'settled' };

export type BrnSelectReconcile =
	{ readonly kind: 'idle' } | { readonly kind: 'pending'; readonly from: 'empty' | 'items' };

export type BrnSelectInitial<Value> =
	| { readonly kind: 'unknown' }
	| { readonly kind: 'captured'; readonly value: Value | null }
	| { readonly kind: 'written'; readonly value: Value | null }
	| { readonly kind: 'known'; readonly value: Value | null };

export function brnSelectInitialValue<Value>(initial: BrnSelectInitial<Value>): Value | null {
	switch (initial.kind) {
		case 'unknown': {
			return null;
		}
		case 'captured':
		case 'written':
		case 'known': {
			return initial.value;
		}
	}
}
