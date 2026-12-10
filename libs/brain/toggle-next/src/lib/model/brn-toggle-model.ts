import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnToggleDataState = 'on' | 'off';

export interface BrnToggleGroupFacts {
	readonly pressed: boolean;
	readonly releasable: boolean;
}

export type BrnToggleState = { readonly kind: 'live' } | { readonly kind: 'destroyed' };

export type BrnToggleEvent<Cause> =
	| { readonly type: 'activated'; readonly pressed: boolean; readonly cause: Cause }
	| { readonly type: 'program-toggle'; readonly pressed: boolean }
	| { readonly type: 'destroyed' };

export type BrnToggleOutsideEvent<Cause> = Extract<BrnToggleEvent<Cause>, { readonly type: 'program-toggle' }>;

export interface BrnToggleCommand<Cause> {
	readonly type: 'propose-change';
	readonly pressed: boolean;
	readonly cause: Cause | null;
}

export type BrnToggleDecision = BrnDecision | 'proposed';

export interface BrnToggleResult {
	readonly decision: BrnToggleDecision;
}

export interface BrnToggleStep<Cause> {
	readonly state: BrnToggleState;
	readonly commands: readonly BrnToggleCommand<Cause>[];
	readonly result: BrnToggleResult;
}

export const BRN_TOGGLE_INITIAL_STATE: BrnToggleState = { kind: 'live' };
