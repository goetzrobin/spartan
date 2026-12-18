import type { BrnToastTimeoutChange, BrnToastTimer } from './brn-toast-model';

export type BrnToastTimerCause =
	| { readonly kind: 're-added' }
	| { readonly kind: 'updated'; readonly timeout: BrnToastTimeoutChange['kind'] }
	| { readonly kind: 'settled' };

export type BrnToastTimerPlan = 'keep' | 'clear' | 'schedule';

export type BrnToastTimerNeed = 'timed' | 'untimed';

export type BrnToastTimerOrigin = 'loading' | 'shown';

export interface BrnToastTimerPlanInput {
	readonly timer: BrnToastTimer;
	readonly origin: BrnToastTimerOrigin;
	readonly need: BrnToastTimerNeed;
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

function restartsFrom(origin: BrnToastTimerOrigin): boolean {
	switch (origin) {
		case 'loading': {
			return true;
		}
		case 'shown': {
			return false;
		}
	}
}

function planForTimed(input: BrnToastTimerPlanInput): BrnToastTimerPlan {
	switch (input.timer.kind) {
		case 'none': {
			return 'schedule';
		}
		case 'running':
		case 'stopped':
		case 'expired-while-stopped': {
			return restartsFrom(input.origin) || restartsOnCause(input.cause) ? 'schedule' : 'keep';
		}
	}
}

function planForUntimed(timer: BrnToastTimer): BrnToastTimerPlan {
	switch (timer.kind) {
		case 'none': {
			return 'keep';
		}
		case 'running':
		case 'stopped':
		case 'expired-while-stopped': {
			return 'clear';
		}
	}
}

export function brnToastTimerPlan(input: BrnToastTimerPlanInput): BrnToastTimerPlan {
	switch (input.need) {
		case 'timed': {
			return planForTimed(input);
		}
		case 'untimed': {
			return planForUntimed(input.timer);
		}
	}
}
