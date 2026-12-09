import type { BrnMs, BrnPx, BrnTextDirection } from '@spartan-ng/brain/core';
import { brnTabsPixels } from './brn-tabs-pixels';

export type BrnTabsScrollDirection = 'after' | 'before';
export type BrnTabsPagingMode = 'disabled' | 'fitting' | 'paginated';

export type BrnTabsScrollTarget =
	| { readonly kind: 'position'; readonly position: BrnPx }
	| { readonly kind: 'start' }
	| { readonly kind: 'end' }
	| { readonly kind: 'nowhere' };

export interface BrnTabsPagingMetrics {
	readonly view: BrnPx;
	readonly content: BrnPx;
	readonly host: BrnPx;
	readonly direction: BrnTextDirection;
}

export interface BrnTabsPagingLabel {
	readonly before: BrnPx;
	readonly after: BrnPx;
}

export interface BrnTabsPagingShared {
	readonly distance: BrnPx;
	readonly max: BrnPx;
	readonly mode: BrnTabsPagingMode;
	readonly direction: BrnTextDirection;
	readonly holds: number;
}

export type BrnTabsPagingState =
	| (BrnTabsPagingShared & { readonly kind: 'resting' })
	| (BrnTabsPagingShared & { readonly kind: 'holding'; readonly toward: BrnTabsScrollDirection })
	| (BrnTabsPagingShared & { readonly kind: 'destroyed' });

export type BrnTabsPagingEvent<Label> =
	| { readonly type: 'disabled-input-changed'; readonly disabled: boolean }
	| { readonly type: 'layout-changed' }
	| { readonly type: 'track-rendered' }
	| { readonly type: 'program-measure' }
	| { readonly type: 'track-measured'; readonly metrics: BrnTabsPagingMetrics | null }
	| {
			readonly type: 'paginator-clicked';
			readonly toward: BrnTabsScrollDirection;
			readonly metrics: BrnTabsPagingMetrics | null;
	  }
	| { readonly type: 'paginator-pressed'; readonly toward: BrnTabsScrollDirection; readonly primary: boolean }
	| { readonly type: 'paginator-released' }
	| { readonly type: 'pointer-ended'; readonly hold: number }
	| { readonly type: 'pointer-left' }
	| { readonly type: 'hold-elapsed'; readonly hold: number; readonly metrics: BrnTabsPagingMetrics | null }
	| { readonly type: 'label-focused'; readonly label: Label; readonly index: number }
	| { readonly type: 'active-label-changed'; readonly label: Label }
	| {
			readonly type: 'label-measured';
			readonly label: BrnTabsPagingLabel | null;
			readonly metrics: BrnTabsPagingMetrics | null;
	  }
	| { readonly type: 'label-key-activated'; readonly index: number }
	| {
			readonly type: 'program-page';
			readonly toward: BrnTabsScrollDirection;
			readonly metrics: BrnTabsPagingMetrics | null;
	  }
	| { readonly type: 'program-hold-stop' }
	| {
			readonly type: 'program-scroll';
			readonly target: BrnTabsScrollTarget;
			readonly metrics: BrnTabsPagingMetrics | null;
	  }
	| { readonly type: 'program-reveal'; readonly label: Label }
	| { readonly type: 'destroyed' };

export type BrnTabsPagingOutsideEvent = never;

export type BrnTabsPagingCommand<Label> =
	| { readonly type: 'measure-track' }
	| { readonly type: 'reset-native-scroll' }
	| { readonly type: 'measure-label'; readonly label: Label }
	| { readonly type: 'await-hold'; readonly hold: number; readonly delay: BrnMs }
	| { readonly type: 'cancel-hold'; readonly hold: number }
	| { readonly type: 'watch-pointer-end'; readonly hold: number }
	| { readonly type: 'emit-index-focused'; readonly index: number }
	| { readonly type: 'emit-select-focused'; readonly index: number };

export interface BrnTabsPagingStep<Label> {
	readonly state: BrnTabsPagingState;
	readonly commands: readonly BrnTabsPagingCommand<Label>[];
}

export const BRN_TABS_PAGING_VIEW_FRACTION = 3;

export function brnInitialTabsPagingState(): BrnTabsPagingState {
	return {
		kind: 'resting',
		distance: brnTabsPixels(0),
		max: brnTabsPixels(0),
		mode: 'fitting',
		direction: 'ltr',
		holds: 0,
	};
}
