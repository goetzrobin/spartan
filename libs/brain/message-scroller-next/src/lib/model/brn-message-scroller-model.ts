import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';

export type BrnMessageScrollerDefaultScrollPosition = 'start' | 'end' | 'last-anchor';

export type BrnMessageScrollerEdge = 'start' | 'end';

export type BrnMessageScrollerScrollAlign = 'start' | 'center' | 'end' | 'nearest';

export type BrnMessageScrollerBehavior = 'auto' | 'smooth' | 'instant';

export interface BrnMessageScrollerScrollable {
	readonly start: boolean;
	readonly end: boolean;
}

export interface BrnMessageScrollerVisibilityState {
	readonly currentAnchorId: string | null;
	readonly visibleMessageIds: readonly string[];
}

export interface BrnMessageScrollerSettings {
	readonly autoScroll: boolean;
	readonly defaultScrollPosition: BrnMessageScrollerDefaultScrollPosition;
	readonly scrollEdgeThreshold: BrnPx;
	readonly scrollPreviousItemPeek: BrnPx;
	readonly scrollMargin: BrnPx;
}

export interface BrnMessageScrollerTarget {
	readonly align: BrnMessageScrollerScrollAlign;
	readonly behavior: BrnMessageScrollerBehavior;
	readonly scrollMargin: BrnPx | null;
}

export interface BrnMessageScrollerItemProbe<Part> {
	readonly part: Part;
	readonly messageId: string | null;
	readonly anchor: boolean;
	readonly top: BrnPx;
	readonly height: BrnPx;
}

export interface BrnMessageScrollerMeasurement<Part> {
	readonly scrollTop: BrnPx;
	readonly clientHeight: BrnPx;
	readonly scrollHeight: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly paddingStart: BrnPx;
	readonly paddingEnd: BrnPx;
	readonly spacerHeight: BrnPx;
	readonly items: readonly BrnMessageScrollerItemProbe<Part>[];
	readonly nested: readonly BrnMessageScrollerItemProbe<Part>[];
}

export type BrnMessageScrollerView<Part> = BrnMessageScrollerMeasurement<Part> | null;

export type BrnMessageScrollerMode<Part> =
	| { readonly kind: 'following-bottom' }
	| { readonly kind: 'free-scrolling' }
	| { readonly kind: 'anchored-to-message'; readonly turn: Part }
	| { readonly kind: 'settling-jump' };

export type BrnMessageScrollerWait =
	| { readonly kind: 'frame'; readonly timer: number }
	| { readonly kind: 'autoscrolling'; readonly timer: number; readonly delay: BrnMs };

export type BrnMessageScrollerFrameWait = Extract<BrnMessageScrollerWait, { readonly kind: 'frame' }>;
export type BrnMessageScrollerAutoscrollingWait = Extract<BrnMessageScrollerWait, { readonly kind: 'autoscrolling' }>;

export interface BrnMessageScrollerFrameDue {
	readonly paint: boolean;
	readonly resize: boolean;
	readonly target: boolean;
	readonly commit: boolean;
	readonly visibility: boolean;
}

export type BrnMessageScrollerFrame =
	| { readonly kind: 'idle' }
	| { readonly kind: 'pending'; readonly wait: BrnMessageScrollerFrameWait; readonly due: BrnMessageScrollerFrameDue };

export type BrnMessageScrollerAutoscrolling =
	{ readonly kind: 'off' } | { readonly kind: 'on'; readonly wait: BrnMessageScrollerAutoscrollingWait };

export type BrnMessageScrollerPendingTarget =
	| { readonly kind: 'none' }
	| { readonly kind: 'queued'; readonly messageId: string; readonly target: BrnMessageScrollerTarget };

export type BrnMessageScrollerPrependAnchor<Part> =
	{ readonly kind: 'none' } | { readonly kind: 'captured'; readonly part: Part; readonly viewportTop: BrnPx };

export type BrnMessageScrollerObserver<Watch> =
	| { readonly kind: 'none' }
	| { readonly kind: 'live'; readonly watch: Watch; readonly inset: BrnPx }
	| { readonly kind: 'layout' };

export type BrnMessageScrollerVisibility<Watch> =
	| { readonly kind: 'off' }
	| {
			readonly kind: 'tracking';
			readonly observer: BrnMessageScrollerObserver<Watch>;
			readonly intersecting: readonly string[];
			readonly published: BrnMessageScrollerVisibilityState;
	  };

export interface BrnMessageScrollerRegistration<Part> {
	readonly messageId: string;
	readonly part: Part;
}

export interface BrnMessageScrollerContentParts<Part> {
	readonly content: Part;
	readonly spacer: Part | null;
}

export type BrnMessageScrollerOpening = 'pending' | 'applied';

export interface BrnMessageScrollerItems<Part> {
	readonly count: number;
	readonly first: Part | null;
}

export interface BrnMessageScrollerShared<Part, Watch> {
	readonly settings: BrnMessageScrollerSettings;
	readonly preserveScrollOnPrepend: boolean;
	readonly viewport: Part | null;
	readonly content: BrnMessageScrollerContentParts<Part> | null;
	readonly messages: readonly BrnMessageScrollerRegistration<Part>[];
	readonly items: BrnMessageScrollerItems<Part>;
	readonly opening: BrnMessageScrollerOpening;
	readonly painted: boolean;
	readonly pendingTarget: BrnMessageScrollerPendingTarget;
	readonly prependAnchor: BrnMessageScrollerPrependAnchor<Part>;
	readonly handledAnchors: readonly Part[];
	readonly spacerHeight: BrnPx;
	readonly lastScrollTop: BrnPx;
	readonly scrollable: BrnMessageScrollerScrollable;
	readonly autoscrolling: BrnMessageScrollerAutoscrolling;
	readonly frame: BrnMessageScrollerFrame;
	readonly visibility: BrnMessageScrollerVisibility<Watch>;
	readonly timers: number;
}

export type BrnMessageScrollerLive<Part, Watch> = BrnMessageScrollerMode<Part> & BrnMessageScrollerShared<Part, Watch>;

export type BrnMessageScrollerState<Part, Watch> = BrnMessageScrollerLive<Part, Watch> | { readonly kind: 'destroyed' };

export interface BrnMessageScrollerIntersection {
	readonly messageId: string;
	readonly intersecting: boolean;
}

export type BrnMessageScrollerEvent<Part, Watch> =
	| {
			readonly type: 'settings-changed';
			readonly settings: BrnMessageScrollerSettings;
			readonly measurement: BrnMessageScrollerView<Part>;
	  }
	| { readonly type: 'prepend-preservation-changed'; readonly preserve: boolean }
	| { readonly type: 'viewport-attached'; readonly viewport: Part }
	| { readonly type: 'viewport-detached'; readonly viewport: Part }
	| { readonly type: 'content-attached'; readonly content: Part }
	| { readonly type: 'content-detached'; readonly content: Part }
	| {
			readonly type: 'spacer-mounted';
			readonly content: Part;
			readonly spacer: Part;
			readonly measurement: BrnMessageScrollerView<Part>;
	  }
	| { readonly type: 'message-registered'; readonly messageId: string; readonly part: Part }
	| { readonly type: 'message-unregistered'; readonly messageId: string; readonly part: Part }
	| { readonly type: 'content-changed'; readonly measurement: BrnMessageScrollerView<Part> }
	| { readonly type: 'resize-observed' }
	| { readonly type: 'scrolled'; readonly measurement: BrnMessageScrollerView<Part> }
	| { readonly type: 'scroll-intent' }
	| {
			readonly type: 'scroll-to-message-requested';
			readonly messageId: string;
			readonly target: BrnMessageScrollerTarget;
			readonly measurement: BrnMessageScrollerView<Part>;
	  }
	| {
			readonly type: 'scroll-to-edge-requested';
			readonly edge: BrnMessageScrollerEdge;
			readonly behavior: BrnMessageScrollerBehavior;
			readonly measurement: BrnMessageScrollerView<Part>;
	  }
	| { readonly type: 'visibility-requested' }
	| { readonly type: 'visibility-released' }
	| { readonly type: 'observer-created'; readonly watch: Watch; readonly inset: BrnPx }
	| { readonly type: 'observer-unavailable' }
	| { readonly type: 'intersections-observed'; readonly entries: readonly BrnMessageScrollerIntersection[] }
	| {
			readonly type: 'wait-ended';
			readonly wait: BrnMessageScrollerWait;
			readonly measurement: BrnMessageScrollerView<Part>;
	  }
	| { readonly type: 'destroyed' };

export type BrnMessageScrollerOutsideEvent = Extract<
	BrnMessageScrollerEvent<never, never>,
	{
		readonly type:
			'scroll-to-message-requested' | 'scroll-to-edge-requested' | 'visibility-requested' | 'visibility-released';
	}
>;

export type BrnMessageScrollerCommand<Part, Watch> =
	| {
			readonly type: 'scroll-viewport';
			readonly viewport: Part;
			readonly top: BrnPx;
			readonly behavior: BrnMessageScrollerBehavior;
	  }
	| { readonly type: 'size-spacer'; readonly spacer: Part; readonly height: BrnPx }
	| { readonly type: 'start-timer'; readonly wait: BrnMessageScrollerWait }
	| { readonly type: 'cancel-timer'; readonly wait: BrnMessageScrollerWait }
	| { readonly type: 'create-observer'; readonly viewport: Part; readonly inset: BrnPx }
	| { readonly type: 'observe'; readonly watch: Watch; readonly part: Part }
	| { readonly type: 'unobserve'; readonly watch: Watch; readonly part: Part }
	| { readonly type: 'disconnect-observer'; readonly watch: Watch };

export interface BrnMessageScrollerStep<Part, Watch> {
	readonly state: BrnMessageScrollerState<Part, Watch>;
	readonly commands: readonly BrnMessageScrollerCommand<Part, Watch>[];
	readonly accepted: boolean;
}

export interface BrnMessageScrollerContext {
	readonly autoscrollingClearDelay: BrnMs;
}

export const BRN_MESSAGE_SCROLLER_POSITION_EPSILON = brnPx(0.5);

export const BRN_MESSAGE_SCROLLER_NO_EDGES: BrnMessageScrollerScrollable = { start: false, end: false };

export const BRN_MESSAGE_SCROLLER_NO_VISIBILITY: BrnMessageScrollerVisibilityState = {
	currentAnchorId: null,
	visibleMessageIds: [],
};

export const BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS: BrnMessageScrollerSettings = {
	autoScroll: false,
	defaultScrollPosition: 'end',
	scrollEdgeThreshold: brnPx(8),
	scrollPreviousItemPeek: brnPx(64),
	scrollMargin: brnPx(0),
};

export function brnInitialMessageScrollerState<Part, Watch>(
	settings: BrnMessageScrollerSettings,
): BrnMessageScrollerLive<Part, Watch> {
	return {
		kind: settings.autoScroll ? 'following-bottom' : 'free-scrolling',
		settings,
		preserveScrollOnPrepend: true,
		viewport: null,
		content: null,
		messages: [],
		items: { count: 0, first: null },
		opening: 'pending',
		painted: false,
		pendingTarget: { kind: 'none' },
		prependAnchor: { kind: 'none' },
		handledAnchors: [],
		spacerHeight: brnPx(0),
		lastScrollTop: brnPx(0),
		scrollable: BRN_MESSAGE_SCROLLER_NO_EDGES,
		autoscrolling: { kind: 'off' },
		frame: { kind: 'idle' },
		visibility: { kind: 'off' },
		timers: 0,
	};
}
