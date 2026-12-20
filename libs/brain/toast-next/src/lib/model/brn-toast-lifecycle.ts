import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnToastContext, BrnToastDetails, BrnToastLiveState, BrnToastStep } from './brn-toast-model';

export type BrnToastLifecycle =
	{ readonly kind: 'loading' } | { readonly kind: 'timed'; readonly duration: BrnMs } | { readonly kind: 'persistent' };

export type BrnToastLifecycleKind = BrnToastLifecycle['kind'];

export const BRN_TOAST_LOADING_TYPE = 'loading';

export function brnToastLifecycle(content: BrnToastDetails<unknown>, context: BrnToastContext): BrnToastLifecycle {
	if (content.type === BRN_TOAST_LOADING_TYPE) return { kind: 'loading' };
	const duration = content.timeout ?? context.timeout;
	return duration > 0 ? { kind: 'timed', duration } : { kind: 'persistent' };
}

export function brnToastEntered<Data>(state: BrnToastLiveState<Data>, id: string): BrnToastStep<Data> {
	if (!state.toasts.some((toast) => toast.id === id && toast.phase === 'starting')) return { state, commands: [] };
	const toasts = state.toasts.map((toast) => (toast.id === id ? { ...toast, phase: 'open' as const } : toast));
	return { state: { ...state, toasts }, commands: [{ type: 'measure-toast', id }] };
}
