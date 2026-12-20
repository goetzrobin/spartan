import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnToastLifecycle, BrnToastLifecycleKind } from './brn-toast-lifecycle';
import type { BrnToastTimeoutChange, BrnToastTimer } from './brn-toast-model';

export type BrnToastTimerCause =
	| { readonly kind: 're-added' }
	| { readonly kind: 'updated'; readonly timeout: BrnToastTimeoutChange['kind'] }
	| { readonly kind: 'settled' };

export type BrnToastTimerPlan =
	{ readonly kind: 'keep' } | { readonly kind: 'clear' } | { readonly kind: 'schedule'; readonly delay: BrnMs };

export interface BrnToastTimerPlanInput {
	readonly timer: BrnToastTimer;
	readonly from: BrnToastLifecycleKind;
	readonly to: BrnToastLifecycle;
	readonly cause: BrnToastTimerCause;
}

function restartsOnCause(cause: BrnToastTimerCause): boolean {
	switch (cause.kind) {
		case 're-added':
		case 'settled': {
			return true;
		}
		case 'updated': {
			switch (cause.timeout) {
				case 'set': {
					return true;
				}
				case 'kept': {
					return false;
				}
			}
		}
	}
}

function restartsFrom(from: BrnToastLifecycleKind): boolean {
	switch (from) {
		case 'loading': {
			return true;
		}
		case 'timed':
		case 'persistent': {
			return false;
		}
	}
}

function planForTimed(input: BrnToastTimerPlanInput, delay: BrnMs): BrnToastTimerPlan {
	switch (input.timer.kind) {
		case 'none': {
			return { kind: 'schedule', delay };
		}
		case 'running':
		case 'stopped':
		case 'expired-while-stopped': {
			return restartsFrom(input.from) || restartsOnCause(input.cause) ? { kind: 'schedule', delay } : { kind: 'keep' };
		}
	}
}

function planForUntimed(timer: BrnToastTimer): BrnToastTimerPlan {
	switch (timer.kind) {
		case 'none': {
			return { kind: 'keep' };
		}
		case 'running':
		case 'stopped':
		case 'expired-while-stopped': {
			return { kind: 'clear' };
		}
	}
}

export function brnToastTimerPlan(input: BrnToastTimerPlanInput): BrnToastTimerPlan {
	switch (input.to.kind) {
		case 'timed': {
			return planForTimed(input, input.to.duration);
		}
		case 'loading':
		case 'persistent': {
			return planForUntimed(input.timer);
		}
	}
}
