import { type BrnMs, type BrnPx, brnMs } from '@spartan-ng/brain/core/pure';
import type {
	BrnDrawerKeyboardAlign,
	BrnDrawerKeyboardBand,
	BrnDrawerKeyboardScrollReading,
} from './brn-drawer-keyboard-align';
import type {
	BrnDrawerKeyboardMemory,
	BrnDrawerKeyboardViewportReading,
	BrnDrawerLayoutSize,
} from './brn-drawer-keyboard-viewport';

export const BRN_DRAWER_KEYBOARD_REALIGN_PASSES = 4;
export const BRN_DRAWER_KEYBOARD_REALIGN_INTERVAL = brnMs(150);
export const BRN_DRAWER_KEYBOARD_TAP_FOCUS_SETTLE = brnMs(0);
export const BRN_DRAWER_KEYBOARD_TAP_MOVE_THRESHOLD = 10;

export interface BrnDrawerKeyboardContext {
	readonly open: boolean;
	readonly modal: boolean;
	readonly nestedOpen: boolean;
	readonly android: boolean;
}

export interface BrnDrawerKeyboardPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnDrawerKeyboardInlineStyle {
	readonly opacity: string;
	readonly transform: string;
	readonly transition: string;
}

export interface BrnDrawerKeyboardSlackBaseline {
	readonly overflowAnchor: string;
	readonly paddingBottom: string;
	readonly scrollPaddingBottom: string;
	readonly computedPaddingBottom: BrnPx;
	readonly computedScrollPaddingBottom: BrnPx;
}

export type BrnDrawerKeyboardSlack<N> =
	| { readonly kind: 'none' }
	| { readonly kind: 'applied'; readonly scroller: N; readonly baseline: BrnDrawerKeyboardSlackBaseline };

export type BrnDrawerKeyboardTouch =
	{ readonly kind: 'none' } | ({ readonly kind: 'pressed' } & BrnDrawerKeyboardPoint) | { readonly kind: 'moved' };

export type BrnDrawerKeyboardRealign =
	{ readonly kind: 'idle' } | { readonly kind: 'waiting'; readonly remaining: number };

export interface BrnDrawerKeyboardPreempted<N> {
	readonly field: N;
	readonly previous: BrnDrawerKeyboardInlineStyle;
}

export type BrnDrawerKeyboardBase =
	| { readonly kind: 'pending'; readonly at: BrnDrawerKeyboardPoint }
	| { readonly kind: 'settled'; readonly at: BrnDrawerKeyboardPoint };

export interface BrnDrawerKeyboardSession<N> {
	readonly root: N;
	readonly base: BrnDrawerKeyboardBase;
	readonly memory: BrnDrawerKeyboardMemory;
	readonly field: N | null;
	readonly preempted: BrnDrawerKeyboardPreempted<N> | null;
	readonly programmatic: boolean;
	readonly touch: BrnDrawerKeyboardTouch;
	readonly align: BrnDrawerKeyboardAlign<N>;
	readonly slack: BrnDrawerKeyboardSlack<N>;
	readonly realign: BrnDrawerKeyboardRealign;
}

export type BrnDrawerKeyboardState<N> =
	| { readonly kind: 'inactive'; readonly root: N | null }
	| { readonly kind: 'starting'; readonly root: N }
	| ({ readonly kind: 'active' } & BrnDrawerKeyboardSession<N>);

export type BrnDrawerKeyboardFocusTarget<N> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'field';
			readonly field: N;
			readonly top: BrnPx;
			readonly bottom: BrnPx;
			readonly style: BrnDrawerKeyboardInlineStyle;
	  };

export type BrnDrawerKeyboardScroller<N> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'found';
			readonly scroller: N;
			readonly top: BrnPx;
			readonly bottom: BrnPx;
			readonly baseline: BrnDrawerKeyboardSlackBaseline;
	  };

export type BrnDrawerKeyboardTap<N> =
	| { readonly kind: 'none' }
	| { readonly kind: 'blocked' }
	| {
			readonly kind: 'field';
			readonly focus: N;
			readonly click: N;
			readonly contained: boolean;
			readonly point: BrnDrawerKeyboardPoint;
			readonly pinched: boolean;
			readonly focused: boolean;
			readonly visualViewport: boolean;
			readonly viewport: BrnDrawerKeyboardViewportReading;
	  };

export interface BrnDrawerKeyboardSessionReading<N> extends BrnDrawerLayoutSize {
	readonly scroll: BrnDrawerKeyboardPoint;
	readonly active: N | null;
}

export type BrnDrawerKeyboardEvent<N> =
	| { readonly type: 'opened' }
	| { readonly type: 'closed' }
	| { readonly type: 'provider-destroyed' }
	| { readonly type: 'viewport-attached'; readonly root: N }
	| { readonly type: 'viewport-detached' }
	| ({ readonly type: 'session-read' } & BrnDrawerKeyboardSessionReading<N>)
	| { readonly type: 'base-settled'; readonly scroll: BrnDrawerKeyboardPoint }
	| { readonly type: 'focused'; readonly target: N | null }
	| { readonly type: 'focus-entered'; readonly field: N | null; readonly viewport: BrnDrawerKeyboardViewportReading }
	| {
			readonly type: 'focus-left';
			readonly related: BrnDrawerKeyboardFocusTarget<N>;
			readonly viewport: BrnDrawerKeyboardViewportReading;
	  }
	| { readonly type: 'viewport-changed'; readonly active: N | null }
	| {
			readonly type: 'page-scrolled';
			readonly scroll: BrnDrawerKeyboardPoint;
			readonly viewport: BrnDrawerKeyboardViewportReading;
	  }
	| { readonly type: 'pointer-pressed' }
	| { readonly type: 'frame-elapsed' }
	| { readonly type: 'realign-elapsed' }
	| {
			readonly type: 'page-measured';
			readonly contained: boolean;
			readonly scroll: BrnDrawerKeyboardPoint;
			readonly viewport: BrnDrawerKeyboardViewportReading;
	  }
	| {
			readonly type: 'alignment-measured';
			readonly viewport: BrnDrawerKeyboardViewportReading;
			readonly scroller: BrnDrawerKeyboardScroller<N>;
	  }
	| {
			readonly type: 'scroll-measured';
			readonly scroller: N;
			readonly band: BrnDrawerKeyboardBand;
			readonly reading: BrnDrawerKeyboardScrollReading;
	  }
	| ({ readonly type: 'touch-started' } & BrnDrawerKeyboardPoint)
	| ({ readonly type: 'touch-moved' } & BrnDrawerKeyboardPoint)
	| { readonly type: 'touch-ended'; readonly tap: BrnDrawerKeyboardTap<N> }
	| { readonly type: 'touch-cancelled' }
	| { readonly type: 'tap-focus-timer-elapsed' };

export type BrnDrawerKeyboardOutsideEvent = never;

export type BrnDrawerKeyboardCommand<N> =
	| { readonly type: 'listen' }
	| { readonly type: 'unlisten' }
	| { readonly type: 'read-session'; readonly root: N }
	| { readonly type: 'settle-base' }
	| { readonly type: 'measure-page'; readonly root: N; readonly field: N }
	| { readonly type: 'measure-alignment'; readonly root: N; readonly field: N }
	| { readonly type: 'measure-scroll'; readonly scroller: N; readonly field: N; readonly band: BrnDrawerKeyboardBand }
	| { readonly type: 'set-inset'; readonly root: N; readonly inset: BrnPx }
	| { readonly type: 'remove-inset'; readonly root: N }
	| {
			readonly type: 'apply-slack';
			readonly scroller: N;
			readonly paddingBottom: BrnPx;
			readonly scrollPaddingBottom: BrnPx;
	  }
	| { readonly type: 'restore-slack'; readonly scroller: N; readonly baseline: BrnDrawerKeyboardSlackBaseline }
	| ({ readonly type: 'scroll-window' } & BrnDrawerKeyboardPoint)
	| { readonly type: 'scroll-to'; readonly scroller: N; readonly top: BrnPx }
	| { readonly type: 'request-frame' }
	| { readonly type: 'cancel-frame' }
	| { readonly type: 'start-realign'; readonly delay: BrnMs }
	| { readonly type: 'start-tap-focus-timer'; readonly delay: BrnMs }
	| { readonly type: 'cancel-tap-focus-timer' }
	| { readonly type: 'cancel-realign' }
	| { readonly type: 'override-geometry'; readonly field: N; readonly translateY: BrnPx }
	| { readonly type: 'restore-geometry'; readonly field: N; readonly previous: BrnDrawerKeyboardInlineStyle }
	| { readonly type: 'focus'; readonly field: N }
	| { readonly type: 'focus-without-scroll'; readonly field: N }
	| ({ readonly type: 'dispatch-click'; readonly target: N } & BrnDrawerKeyboardPoint)
	| { readonly type: 'restore-focus-options'; readonly field: N };

export interface BrnDrawerKeyboardStep<N> {
	readonly state: BrnDrawerKeyboardState<N>;
	readonly commands: readonly BrnDrawerKeyboardCommand<N>[];
	readonly prevent: boolean;
}

export function brnInitialDrawerKeyboardState<N>(): BrnDrawerKeyboardState<N> {
	return { kind: 'inactive', root: null };
}
