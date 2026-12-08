export interface BrnCheckboxIndicatorLive {
	readonly keepMounted: boolean;
	readonly change: number;
}

export type BrnCheckboxIndicatorState =
	| { readonly kind: 'detached' }
	| ({ readonly kind: 'hidden' } & BrnCheckboxIndicatorLive)
	| ({ readonly kind: 'starting' } & BrnCheckboxIndicatorLive)
	| ({ readonly kind: 'shown' } & BrnCheckboxIndicatorLive)
	| ({ readonly kind: 'ending' } & BrnCheckboxIndicatorLive)
	| { readonly kind: 'destroyed' };

export type BrnCheckboxIndicatorEvent =
	| { readonly type: 'attached'; readonly shown: boolean; readonly keepMounted: boolean }
	| { readonly type: 'keep-mounted-input-changed'; readonly keepMounted: boolean }
	| { readonly type: 'display-changed'; readonly shown: boolean }
	| { readonly type: 'frame-passed'; readonly change: number }
	| { readonly type: 'animations-finished'; readonly change: number }
	| { readonly type: 'destroyed' };

export type BrnCheckboxIndicatorOutsideEvent = never;

export type BrnCheckboxIndicatorCommand =
	| { readonly type: 'mount' }
	| { readonly type: 'unmount' }
	| { readonly type: 'watch-display' }
	| { readonly type: 'await-frame'; readonly change: number }
	| { readonly type: 'await-animations'; readonly change: number };

export interface BrnCheckboxIndicatorStep {
	readonly state: BrnCheckboxIndicatorState;
	readonly commands: readonly BrnCheckboxIndicatorCommand[];
}

export const BRN_INITIAL_CHECKBOX_INDICATOR_STATE: BrnCheckboxIndicatorState = { kind: 'detached' };
