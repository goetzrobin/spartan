import type { BrnMs } from '@spartan-ng/brain/core';

export type BrnAvatarFallbackState =
	{ readonly kind: 'unset' } | { readonly kind: 'waiting' } | { readonly kind: 'elapsed' };

export type BrnAvatarFallbackEvent =
	{ readonly type: 'delay-input-changed'; readonly delay: BrnMs } | { readonly type: 'delay-elapsed' };

export type BrnAvatarFallbackOutsideEvent = never;

export type BrnAvatarFallbackCommand =
	{ readonly type: 'start-delay'; readonly delay: BrnMs } | { readonly type: 'cancel-delay' };

export interface BrnAvatarFallbackStep {
	readonly state: BrnAvatarFallbackState;
	readonly commands: readonly BrnAvatarFallbackCommand[];
}

export const BRN_AVATAR_FALLBACK_INITIAL_STATE: BrnAvatarFallbackState = { kind: 'unset' };

export const BRN_AVATAR_NO_DELAY = 0;

const UNCHANGED: readonly never[] = [];

function configured(state: BrnAvatarFallbackState, delay: BrnMs): BrnAvatarFallbackStep {
	switch (state.kind) {
		case 'unset': {
			return delay === BRN_AVATAR_NO_DELAY
				? { state: { kind: 'elapsed' }, commands: UNCHANGED }
				: { state: { kind: 'waiting' }, commands: [{ type: 'start-delay', delay }] };
		}
		case 'waiting': {
			return delay === BRN_AVATAR_NO_DELAY
				? { state: { kind: 'elapsed' }, commands: [{ type: 'cancel-delay' }] }
				: { state, commands: [{ type: 'cancel-delay' }, { type: 'start-delay', delay }] };
		}
		case 'elapsed': {
			return { state, commands: UNCHANGED };
		}
	}
}

function elapsed(state: BrnAvatarFallbackState): BrnAvatarFallbackStep {
	switch (state.kind) {
		case 'unset':
		case 'elapsed': {
			return { state, commands: UNCHANGED };
		}
		case 'waiting': {
			return { state: { kind: 'elapsed' }, commands: UNCHANGED };
		}
	}
}

export function nextBrnAvatarFallbackState(
	state: BrnAvatarFallbackState,
	event: BrnAvatarFallbackEvent,
): BrnAvatarFallbackStep {
	switch (event.type) {
		case 'delay-input-changed': {
			return configured(state, event.delay);
		}
		case 'delay-elapsed': {
			return elapsed(state);
		}
	}
}

export function brnAvatarFallbackDelayEnded(outcome: 'completed' | 'refused'): BrnAvatarFallbackEvent {
	switch (outcome) {
		case 'completed':
		case 'refused': {
			return { type: 'delay-elapsed' };
		}
	}
}
