export interface BrnSelectIndicatorLive {
	readonly keepMounted: boolean;
	readonly change: number;
}

export type BrnSelectIndicatorState =
	| { readonly kind: 'detached' }
	| ({ readonly kind: 'attached' } & BrnSelectIndicatorLive)
	| ({ readonly kind: 'hidden' } & BrnSelectIndicatorLive)
	| ({ readonly kind: 'starting' } & BrnSelectIndicatorLive)
	| ({ readonly kind: 'shown' } & BrnSelectIndicatorLive)
	| ({ readonly kind: 'ending' } & BrnSelectIndicatorLive)
	| { readonly kind: 'destroyed' };

export type BrnSelectIndicatorEvent =
	| { readonly type: 'attached'; readonly keepMounted: boolean }
	| { readonly type: 'keep-mounted-input-changed'; readonly keepMounted: boolean }
	| { readonly type: 'display-changed'; readonly shown: boolean }
	| { readonly type: 'frame-passed'; readonly change: number }
	| { readonly type: 'frame-unavailable'; readonly change: number }
	| { readonly type: 'animations-finished'; readonly change: number }
	| { readonly type: 'animations-interrupted'; readonly change: number }
	| { readonly type: 'destroyed' };

export type BrnSelectIndicatorOutsideEvent = never;

export type BrnSelectIndicatorCommand =
	| { readonly type: 'mount' }
	| { readonly type: 'unmount' }
	| { readonly type: 'await-frame'; readonly change: number }
	| { readonly type: 'await-animations'; readonly change: number };

export interface BrnSelectIndicatorStep {
	readonly state: BrnSelectIndicatorState;
	readonly commands: readonly BrnSelectIndicatorCommand[];
}

export const BRN_INITIAL_SELECT_INDICATOR_STATE: BrnSelectIndicatorState = { kind: 'detached' };
