import type { BrnSelectedValue } from './brn-select-model';

export type BrnSelectOpenPhase = { readonly kind: 'entering'; readonly opening: number } | { readonly kind: 'settled' };

export type BrnSelectReconcile =
	{ readonly kind: 'idle' } | { readonly kind: 'pending'; readonly from: 'empty' | 'items' };

export type BrnSelectInitial<Value> =
	| { readonly kind: 'unknown' }
	| { readonly kind: 'captured'; readonly value: BrnSelectedValue<Value> }
	| { readonly kind: 'written'; readonly value: BrnSelectedValue<Value> }
	| { readonly kind: 'known'; readonly value: BrnSelectedValue<Value> };

export function brnSelectInitialSingle<Value>(initial: BrnSelectInitial<Value>): Value | null {
	switch (initial.kind) {
		case 'unknown': {
			return null;
		}
		case 'captured':
		case 'written':
		case 'known': {
			return initial.value.kind === 'single' ? initial.value.value : null;
		}
	}
}
