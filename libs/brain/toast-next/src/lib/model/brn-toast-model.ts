import type { BrnActivationDirection, BrnMs, BrnPx, BrnTransitionPhase } from '@spartan-ng/brain/core';
import type { BrnToastPositionerProps } from './brn-toast-anchoring';
import type { BrnToastSwipeEvent, BrnToastSwipeState } from './brn-toast-swipe';

export type BrnToastPriority = 'low' | 'high';

export type BrnToastCallback = () => void;

export interface BrnToastActionProps {
	readonly children: string | null;
	readonly id: string | null;
	readonly onClick: BrnToastCallback | null;
	readonly disabled: boolean;
}

export interface BrnToastDetails<Data> {
	readonly title: string | null;
	readonly description: string | null;
	readonly type: string | null;
	readonly timeout: BrnMs | null;
	readonly priority: BrnToastPriority;
	readonly data: Data | null;
	readonly onClose: BrnToastCallback | null;
	readonly onRemove: BrnToastCallback | null;
	readonly actionProps: BrnToastActionProps | null;
	readonly positionerProps: BrnToastPositionerProps | null;
}

export type BrnToastChanges<Data> = Readonly<Partial<BrnToastDetails<Data>>>;

export type BrnToastUpdateChanges<Data> = Readonly<Partial<Omit<BrnToastDetails<Data>, 'timeout'>>>;

export type BrnToastTimeoutChange =
	{ readonly kind: 'kept' } | { readonly kind: 'set'; readonly timeout: BrnMs | null };

export type BrnToastTimer =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'running';
			readonly token: number;
			readonly delay: BrnMs;
			readonly remaining: BrnMs;
			readonly startedAt: BrnMs;
	  }
	| { readonly kind: 'stopped'; readonly delay: BrnMs; readonly remaining: BrnMs }
	| { readonly kind: 'expired-while-stopped'; readonly delay: BrnMs };

export type BrnToastPhase = 'open' | BrnTransitionPhase;

export type BrnToastCloseFocus = 'unfocused' | 'focused';

export interface BrnToastEntry<Data> {
	readonly id: string;
	readonly content: BrnToastDetails<Data>;
	readonly phase: BrnToastPhase;
	readonly height: BrnPx;
	readonly updateKey: number;
	readonly timer: BrnToastTimer;
	readonly swipe: BrnToastSwipeState;
	readonly closeFocus: BrnToastCloseFocus;
}

export type BrnToastPresence = 'outside' | 'inside' | 'inside-released' | 'leaving';

export type BrnToastTouch = 'idle' | 'pressing';

export interface BrnToastLive<Data> {
	readonly toasts: readonly BrnToastEntry<Data>[];
	readonly pointer: BrnToastPresence;
	readonly focus: BrnToastPresence;
	readonly windowFocused: boolean;
	readonly touch: BrnToastTouch;
	readonly nextTimer: number;
}

export type BrnToastState<Data> = ({ readonly kind: 'live' } & BrnToastLive<Data>) | { readonly kind: 'destroyed' };

export type BrnToastLiveState<Data> = Extract<BrnToastState<Data>, { readonly kind: 'live' }>;

export type BrnToastSettlement = 'success' | 'error';

export type BrnToastGuardSource = 'viewport' | 'elsewhere';

export type BrnToastEvent<Data> =
	| {
			readonly type: 'toast-added';
			readonly id: string;
			readonly changes: BrnToastChanges<Data>;
			readonly at: BrnMs;
	  }
	| {
			readonly type: 'toast-updated';
			readonly id: string;
			readonly changes: BrnToastUpdateChanges<Data>;
			readonly timeout: BrnToastTimeoutChange;
			readonly at: BrnMs;
	  }
	| { readonly type: 'toast-update-requested'; readonly id: string; readonly derive: BrnToastDerive<Data> }
	| {
			readonly type: 'toast-derived';
			readonly id: string;
			readonly basis: number;
			readonly derive: BrnToastDerive<Data>;
			readonly changes: BrnToastUpdateChanges<Data>;
			readonly timeout: BrnToastTimeoutChange;
			readonly at: BrnMs;
	  }
	| { readonly type: 'toast-closed'; readonly id: string | null; readonly at: BrnMs }
	| {
			readonly type: 'promise-settled';
			readonly id: string;
			readonly outcome: BrnToastSettlement;
			readonly changes: BrnToastUpdateChanges<Data>;
			readonly timeout: BrnMs | null;
			readonly at: BrnMs;
	  }
	| { readonly type: 'enter-finished'; readonly id: string }
	| { readonly type: 'exit-finished'; readonly id: string; readonly at: BrnMs }
	| { readonly type: 'toast-measured'; readonly id: string; readonly height: BrnPx }
	| { readonly type: 'close-focus-changed'; readonly id: string; readonly focus: BrnToastCloseFocus }
	| {
			readonly type: 'toast-swiped';
			readonly id: string;
			readonly swipe: BrnToastSwipeEvent;
			readonly directions: readonly BrnActivationDirection[];
			readonly at: BrnMs;
	  }
	| { readonly type: 'viewport-pointer-entered'; readonly at: BrnMs }
	| { readonly type: 'viewport-pointer-left'; readonly at: BrnMs }
	| { readonly type: 'viewport-focus-entered'; readonly at: BrnMs }
	| { readonly type: 'viewport-focus-left'; readonly at: BrnMs }
	| { readonly type: 'viewport-touch-started'; readonly at: BrnMs }
	| { readonly type: 'touch-released'; readonly at: BrnMs }
	| { readonly type: 'window-blurred'; readonly at: BrnMs }
	| { readonly type: 'window-focused'; readonly at: BrnMs }
	| { readonly type: 'outside-touched'; readonly at: BrnMs }
	| { readonly type: 'guard-entered'; readonly from: BrnToastGuardSource }
	| { readonly type: 'timer-elapsed'; readonly token: number; readonly at: BrnMs }
	| { readonly type: 'destroyed' };

export type BrnToastEventType = BrnToastEvent<unknown>['type'];

export type BrnToastOutsideEvent<Data> = Extract<
	BrnToastEvent<Data>,
	{
		readonly type: 'toast-added' | 'toast-updated' | 'toast-update-requested' | 'toast-closed' | 'promise-settled';
	}
>;

export interface BrnToastDerivedUpdate<Data> {
	readonly changes: BrnToastUpdateChanges<Data>;
	readonly timeout: BrnToastTimeoutChange;
}

export type BrnToastDerive<Data> = (toast: BrnToastEntry<Data>) => BrnToastDerivedUpdate<Data>;

export type BrnToastCommand<Data = unknown> =
	| { readonly type: 'start-timer'; readonly token: number; readonly delay: BrnMs }
	| { readonly type: 'cancel-timer'; readonly token: number }
	| { readonly type: 'notify'; readonly id: string; readonly callback: BrnToastCallback }
	| { readonly type: 'manage-focus'; readonly closed: string | null; readonly candidates: readonly string[] }
	| { readonly type: 'focus-toast'; readonly id: string }
	| { readonly type: 'restore-origin' }
	| {
			readonly type: 'derive-update';
			readonly id: string;
			readonly toast: BrnToastEntry<Data>;
			readonly derive: BrnToastDerive<Data>;
	  }
	| { readonly type: 'await-enter'; readonly id: string }
	| { readonly type: 'measure-toast'; readonly id: string }
	| { readonly type: 'await-exit'; readonly id: string };

export interface BrnToastContext {
	readonly timeout: BrnMs;
	readonly limit: number;
}

export interface BrnToastStep<Data> {
	readonly state: BrnToastState<Data>;
	readonly commands: readonly BrnToastCommand<Data>[];
}

export function brnInitialToastState<Data>(windowFocused: boolean): BrnToastState<Data> {
	return { kind: 'live', toasts: [], pointer: 'outside', focus: 'outside', windowFocused, touch: 'idle', nextTimer: 1 };
}

export function brnToastDetails<Data>(changes: BrnToastChanges<Data>): BrnToastDetails<Data> {
	return {
		title: null,
		description: null,
		type: null,
		timeout: null,
		priority: 'low',
		data: null,
		onClose: null,
		onRemove: null,
		actionProps: null,
		positionerProps: null,
		...changes,
	};
}
