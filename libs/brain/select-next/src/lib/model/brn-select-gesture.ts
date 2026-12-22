import type { BrnPointerType, BrnPx } from '@spartan-ng/brain/core';

export type BrnSelectReleaseGuard =
	{ readonly kind: 'guarded'; readonly dragPx: BrnPx } | { readonly kind: 'dragged' } | { readonly kind: 'unguarded' };

export type BrnSelectGesture<Key> =
	| { readonly kind: 'idle'; readonly pointerType: BrnPointerType; readonly guard: BrnSelectReleaseGuard }
	| {
			readonly kind: 'pressing';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly guard: BrnSelectReleaseGuard;
	  }
	| {
			readonly kind: 'awaiting-click';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly guard: BrnSelectReleaseGuard;
	  };
