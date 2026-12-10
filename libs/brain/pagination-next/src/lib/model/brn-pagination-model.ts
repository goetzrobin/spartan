import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnPaginationFocus<Target> =
	{ readonly kind: 'outside' } | { readonly kind: 'inside'; readonly target: Target };

export type BrnPaginationState<Target> =
	| {
			readonly kind: 'live';
			readonly pageCount: number;
			readonly focus: BrnPaginationFocus<Target>;
			readonly controls: readonly Target[];
	  }
	| { readonly kind: 'destroyed' };

export interface BrnPaginationContext {
	readonly page: number;
	readonly disabled: boolean;
}

export type BrnPaginationEdge = 'first' | 'previous' | 'next' | 'last';

export type BrnPaginationEvent<Cause, Target> =
	| { readonly type: 'page-count-changed'; readonly pageCount: number }
	| {
			readonly type: 'page-requested';
			readonly page: number;
			readonly cause: Cause;
			readonly ownDisabled: boolean;
	  }
	| {
			readonly type: 'edge-requested';
			readonly edge: BrnPaginationEdge;
			readonly cause: Cause;
			readonly ownDisabled: boolean;
	  }
	| { readonly type: 'program-page-requested'; readonly page: number }
	| { readonly type: 'page-changed' }
	| { readonly type: 'disabled-changed' }
	| { readonly type: 'control-disabled-changed' }
	| { readonly type: 'control-added'; readonly control: Target }
	| { readonly type: 'control-removed'; readonly control: Target }
	| { readonly type: 'focus-entered'; readonly target: Target }
	| { readonly type: 'focus-blurred'; readonly target: Target }
	| { readonly type: 'focus-left' }
	| { readonly type: 'destroyed' };

export type BrnPaginationOutsideEvent<Cause, Target> = Extract<
	BrnPaginationEvent<Cause, Target>,
	{ readonly type: 'program-page-requested' }
>;

export type BrnPaginationCommand<Cause, Target> =
	| { readonly type: 'propose-page'; readonly page: number; readonly cause: Cause | null }
	| { readonly type: 'keep-focus'; readonly target: Target };

export interface BrnPaginationFocusFacts<Target> {
	readonly target: Target;
	readonly controls: readonly Target[];
	readonly focusIdle: boolean;
	readonly available: (control: Target) => boolean;
	readonly current: (control: Target) => boolean;
}

export type BrnPaginationDecision = BrnDecision | 'proposed';

export interface BrnPaginationResult {
	readonly decision: BrnPaginationDecision;
}

export interface BrnPaginationStep<Cause, Target> {
	readonly state: BrnPaginationState<Target>;
	readonly commands: readonly BrnPaginationCommand<Cause, Target>[];
	readonly result: BrnPaginationResult;
}

export const BRN_PAGINATION_FIRST_PAGE = 1;
export const BRN_PAGINATION_NO_PAGES = 0;
export const BRN_PAGINATION_STEP = 1;

export function brnInitialPaginationState<Target>(pageCount: number): BrnPaginationState<Target> {
	return { kind: 'live', pageCount, focus: { kind: 'outside' }, controls: [] };
}
