import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnMessageScrollerLayout, BrnMessageScrollerMeasurement } from './brn-message-scroller-measurement';
import { brnMessageScrollerAfter, brnMessageScrollerRestingMode } from './brn-message-scroller-resting';

export { brnMessageScrollerAfter, brnMessageScrollerRestingMode } from './brn-message-scroller-resting';

export type BrnMessageScrollerDefaultScrollPosition = 'start' | 'end' | 'last-anchor';

export type BrnMessageScrollerReleasedRoom = 'drain' | 'keep';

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
	readonly releasedRoom: BrnMessageScrollerReleasedRoom;
}

export interface BrnMessageScrollerTarget {
	readonly align: BrnMessageScrollerScrollAlign;
	readonly behavior: BrnMessageScrollerBehavior;
	readonly scrollMargin: BrnPx | null;
}

export type {
	BrnMessageScrollerItemBox,
	BrnMessageScrollerItemProbe,
	BrnMessageScrollerLayout,
	BrnMessageScrollerMeasurement,
	BrnMessageScrollerViewportBox,
} from './brn-message-scroller-measurement';

export type BrnMessageScrollerMeasured<Part> = BrnMessageScrollerMeasurement<Part> | null;

export type BrnMessageScrollerView<Part> = BrnMessageScrollerLayout<Part> | null;

export type BrnMessageScrollerRoom = 'tail-spacer' | 'none';

export type BrnMessageScrollerMode<Part> =
	| { readonly kind: 'following-bottom' }
	| { readonly kind: 'pinned-bottom' }
	| { readonly kind: 'free-scrolling' }
	| { readonly kind: 'free-over-released-room' }
	| {
			readonly kind: 'anchored-to-message';
			readonly turn: Part;
			readonly room: BrnMessageScrollerRoom;
			readonly after: BrnMessageScrollerAfter;
	  }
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
	| { readonly kind: 'creating'; readonly inset: BrnPx }
	| { readonly kind: 'live'; readonly watch: Watch; readonly inset: BrnPx }
	| { readonly kind: 'layout' };

export type BrnMessageScrollerVisibility<Watch> =
	| { readonly kind: 'off' }
	| {
			readonly kind: 'tracking';
			readonly requesters: number;
			readonly observer: BrnMessageScrollerObserver<Watch>;
			readonly intersecting: readonly string[];
			readonly published: BrnMessageScrollerVisibilityState;
	  };

export interface BrnMessageScrollerRegistration<Part> {
	readonly messageId: string;
	readonly part: Part;
	readonly anchor: boolean;
}

export interface BrnMessageScrollerContentParts<Part> {
	readonly content: Part;
	readonly spacer: Part | null;
}

export type BrnMessageScrollerAfter = 'follow' | 'rest';

export type BrnMessageScrollerOpening =
	| { readonly kind: 'pending'; readonly then: BrnMessageScrollerAfter }
	| { readonly kind: 'waiting'; readonly then: BrnMessageScrollerAfter }
	| { readonly kind: 'applied'; readonly then: BrnMessageScrollerAfter };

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

export interface BrnMessageScrollerIntersection<Part> {
	readonly part: Part;
	readonly intersecting: boolean;
}

export type BrnMessageScrollerEvent<Part, Watch> =
	| {
			readonly type: 'settings-changed';
			readonly settings: BrnMessageScrollerSettings;
			readonly measurement: BrnMessageScrollerMeasured<Part>;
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
			readonly measurement: BrnMessageScrollerMeasured<Part>;
	  }
	| {
			readonly type: 'message-registered';
			readonly messageId: string;
			readonly part: Part;
			readonly anchor: boolean;
	  }
	| {
			readonly type: 'message-anchor-changed';
			readonly messageId: string;
			readonly part: Part;
			readonly anchor: boolean;
	  }
	| { readonly type: 'message-unregistered'; readonly messageId: string; readonly part: Part }
	| { readonly type: 'content-changed'; readonly measurement: BrnMessageScrollerMeasured<Part> }
	| { readonly type: 'resize-observed' }
	| { readonly type: 'scrolled'; readonly measurement: BrnMessageScrollerMeasured<Part> }
	| { readonly type: 'scroll-intent' }
	| {
			readonly type: 'scroll-to-message-requested';
			readonly messageId: string;
			readonly target: BrnMessageScrollerTarget;
			readonly measurement: BrnMessageScrollerMeasured<Part>;
	  }
	| {
			readonly type: 'scroll-to-edge-requested';
			readonly edge: BrnMessageScrollerEdge;
			readonly behavior: BrnMessageScrollerBehavior;
			readonly measurement: BrnMessageScrollerMeasured<Part>;
	  }
	| { readonly type: 'visibility-requested' }
	| { readonly type: 'visibility-released' }
	| { readonly type: 'observer-created'; readonly watch: Watch; readonly inset: BrnPx }
	| { readonly type: 'observer-unavailable' }
	| { readonly type: 'intersections-observed'; readonly entries: readonly BrnMessageScrollerIntersection<Part>[] }
	| {
			readonly type: 'wait-ended';
			readonly wait: BrnMessageScrollerWait;
			readonly measurement: BrnMessageScrollerMeasured<Part>;
	  }
	| { readonly type: 'destroyed' };

export type BrnMessageScrollerOutsideEvent = Extract<
	BrnMessageScrollerEvent<never, never>,
	{ readonly type: 'visibility-requested' | 'visibility-released' }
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
	releasedRoom: 'drain',
};

export function brnInitialMessageScrollerState<Part, Watch>(
	settings: BrnMessageScrollerSettings,
): BrnMessageScrollerLive<Part, Watch> {
	return {
		...brnMessageScrollerRestingMode(settings),
		settings,
		preserveScrollOnPrepend: true,
		viewport: null,
		content: null,
		messages: [],
		items: { count: 0, first: null },
		opening: { kind: 'pending', then: brnMessageScrollerAfter(settings) },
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
