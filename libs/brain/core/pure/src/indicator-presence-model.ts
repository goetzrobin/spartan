export interface BrnIndicatorPresenceLive {
	readonly keepMounted: boolean;
	readonly change: number;
}

export type BrnIndicatorPresenceState =
	| { readonly kind: 'detached' }
	| ({ readonly kind: 'hidden' } & BrnIndicatorPresenceLive)
	| ({ readonly kind: 'starting' } & BrnIndicatorPresenceLive)
	| ({ readonly kind: 'shown' } & BrnIndicatorPresenceLive)
	| ({ readonly kind: 'ending' } & BrnIndicatorPresenceLive)
	| { readonly kind: 'destroyed' };

export type BrnIndicatorPresenceEvent =
	| { readonly type: 'attached'; readonly shown: boolean; readonly keepMounted: boolean }
	| { readonly type: 'keep-mounted-input-changed'; readonly keepMounted: boolean }
	| { readonly type: 'display-changed'; readonly shown: boolean }
	| { readonly type: 'frame-passed'; readonly change: number }
	| { readonly type: 'frame-unavailable'; readonly change: number }
	| { readonly type: 'animations-finished'; readonly change: number }
	| { readonly type: 'animations-interrupted'; readonly change: number }
	| { readonly type: 'destroyed' };

export type BrnIndicatorPresenceOutsideEvent = Extract<
	BrnIndicatorPresenceEvent,
	{ readonly type: 'attached' | 'keep-mounted-input-changed' | 'display-changed' | 'destroyed' }
>;

export type BrnIndicatorPresenceCommand =
	| { readonly type: 'mount' }
	| { readonly type: 'unmount' }
	| { readonly type: 'await-frame'; readonly change: number }
	| { readonly type: 'await-animations'; readonly change: number };

export interface BrnIndicatorPresenceStep {
	readonly state: BrnIndicatorPresenceState;
	readonly commands: readonly BrnIndicatorPresenceCommand[];
}

export const BRN_INITIAL_INDICATOR_PRESENCE: BrnIndicatorPresenceState = { kind: 'detached' };
