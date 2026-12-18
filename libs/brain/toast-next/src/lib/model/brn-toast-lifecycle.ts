import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnToastContent, BrnToastContext } from './brn-toast-model';

export type BrnToastLifecycle =
	{ readonly kind: 'loading' } | { readonly kind: 'timed'; readonly duration: BrnMs } | { readonly kind: 'persistent' };

export type BrnToastLifecycleKind = BrnToastLifecycle['kind'];

export const BRN_TOAST_LOADING_TYPE = 'loading';

export function brnToastLifecycle(content: BrnToastContent<unknown>, context: BrnToastContext): BrnToastLifecycle {
	if (content.type === BRN_TOAST_LOADING_TYPE) return { kind: 'loading' };
	const duration = content.timeout ?? context.timeout;
	return duration > 0 ? { kind: 'timed', duration } : { kind: 'persistent' };
}
