import type { BrnMs, BrnOrientation, BrnPointerType, BrnPx, BrnTextDirection } from '@spartan-ng/brain/core';
import { BRN_SCROLL_AREA_ZERO } from './brn-scroll-area-pixels';

export interface BrnScrollAreaPair<Value> {
	readonly horizontal: Value;
	readonly vertical: Value;
}

export interface BrnScrollAreaSize {
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export interface BrnScrollAreaHidden {
	readonly horizontal: boolean;
	readonly vertical: boolean;
	readonly corner: boolean;
}

export interface BrnScrollAreaEdges {
	readonly xStart: boolean;
	readonly xEnd: boolean;
	readonly yStart: boolean;
	readonly yEnd: boolean;
}

export interface BrnScrollAreaThreshold {
	readonly xStart: BrnPx;
	readonly xEnd: BrnPx;
	readonly yStart: BrnPx;
	readonly yEnd: BrnPx;
}

export type BrnScrollAreaOverflow =
	| { readonly kind: 'unset' }
	| {
			readonly kind: 'set';
			readonly xStart: BrnPx;
			readonly xEnd: BrnPx;
			readonly yStart: BrnPx;
			readonly yEnd: BrnPx;
	  };

export type BrnScrollAreaThumbPlacement =
	{ readonly kind: 'unplaced' } | { readonly kind: 'placed'; readonly translate: BrnPx; readonly shrunk: BrnPx | null };

export interface BrnScrollAreaPosition {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnScrollAreaScrollbarSlot<Part> {
	readonly part: Part;
	readonly keepMounted: boolean;
}

export interface BrnScrollAreaThumbSlot<Part> {
	readonly part: Part;
	readonly scrollbar: Part;
}

export interface BrnScrollAreaParts<Part> {
	readonly viewport: Part | null;
	readonly corner: Part | null;
	readonly scrollbars: BrnScrollAreaPair<BrnScrollAreaScrollbarSlot<Part> | null>;
	readonly thumbs: BrnScrollAreaPair<BrnScrollAreaThumbSlot<Part> | null>;
}

export type BrnScrollAreaActivity =
	{ readonly kind: 'still' } | { readonly kind: 'scrolling'; readonly wait: BrnScrollAreaScrollingWait };

export type BrnScrollAreaScrollSource = { readonly kind: 'programmatic' } | { readonly kind: 'user' };

export type BrnScrollAreaScrollEnd =
	{ readonly kind: 'none' } | { readonly kind: 'pending'; readonly wait: BrnScrollAreaScrollEndWait };

export type BrnScrollAreaSnap = { readonly kind: 'kept' } | { readonly kind: 'suspended'; readonly saved: string };

export type BrnScrollAreaLayout = 'unmeasured' | 'measured';

export interface BrnScrollAreaShared<Part> {
	readonly parts: BrnScrollAreaParts<Part>;
	readonly layout: BrnScrollAreaLayout;
	readonly hidden: BrnScrollAreaHidden;
	readonly thumbSize: BrnScrollAreaSize;
	readonly cornerSize: BrnScrollAreaSize;
	readonly edges: BrnScrollAreaEdges;
	readonly overflow: BrnScrollAreaOverflow;
	readonly placements: BrnScrollAreaPair<BrnScrollAreaThumbPlacement>;
	readonly position: BrnScrollAreaPosition;
	readonly hovering: boolean;
	readonly pointer: BrnPointerType;
	readonly source: BrnScrollAreaScrollSource;
	readonly activity: BrnScrollAreaPair<BrnScrollAreaActivity>;
	readonly snap: BrnScrollAreaSnap;
	readonly scrollEnd: BrnScrollAreaScrollEnd;
	readonly timers: number;
}

export interface BrnScrollAreaDrag {
	readonly pointerId: number;
	readonly orientation: BrnOrientation;
	readonly startPointer: BrnPx;
	readonly startScroll: BrnPx;
}

export type BrnScrollAreaPhase = { readonly kind: 'idle' } | ({ readonly kind: 'dragging' } & BrnScrollAreaDrag);

export type BrnScrollAreaLive<Part> = BrnScrollAreaPhase & BrnScrollAreaShared<Part>;

export type BrnScrollAreaState<Part> = BrnScrollAreaLive<Part> | { readonly kind: 'destroyed' };

export interface BrnScrollAreaContext {
	readonly threshold: BrnScrollAreaThreshold;
	readonly scrollTimeout: BrnMs;
	readonly scrollEndDelay: BrnMs;
	readonly animationsDelay: BrnMs;
	readonly minThumbSize: BrnPx;
}

export interface BrnScrollAreaTrackProbe {
	readonly size: BrnPx;
	readonly thickness: BrnPx;
	readonly padding: BrnPx;
	readonly start: BrnPx;
}

export interface BrnScrollAreaThumbProbe {
	readonly size: BrnPx;
	readonly margin: BrnPx;
}

export interface BrnScrollAreaAxisProbe {
	readonly track: BrnScrollAreaTrackProbe;
	readonly thumb: BrnScrollAreaThumbProbe | null;
}

export interface BrnScrollAreaViewportProbe {
	readonly clientHeight: BrnPx;
	readonly scrollHeight: BrnPx;
	readonly clientWidth: BrnPx;
	readonly scrollWidth: BrnPx;
	readonly scrollTop: BrnPx;
	readonly scrollLeft: BrnPx;
	readonly snapType: string;
}

export interface BrnScrollAreaMeasurement {
	readonly viewport: BrnScrollAreaViewportProbe | null;
	readonly direction: BrnTextDirection;
	readonly axes: BrnScrollAreaPair<BrnScrollAreaAxisProbe | null>;
}

export interface BrnScrollAreaPointer {
	readonly pointerId: number;
	readonly button: number;
	readonly buttons: number;
	readonly clientX: BrnPx;
	readonly clientY: BrnPx;
}

export type BrnScrollAreaPartName = 'viewport' | 'corner';

export type BrnScrollAreaWait<Part> =
	| { readonly kind: 'scrolling'; readonly orientation: BrnOrientation; readonly timer: number }
	| { readonly kind: 'scroll-end'; readonly timer: number }
	| { readonly kind: 'animations-delay'; readonly viewport: Part }
	| { readonly kind: 'animations'; readonly viewport: Part };

export type BrnScrollAreaScrollingWait = Extract<BrnScrollAreaWait<never>, { readonly kind: 'scrolling' }>;
export type BrnScrollAreaScrollEndWait = Extract<BrnScrollAreaWait<never>, { readonly kind: 'scroll-end' }>;

export type BrnScrollAreaEvent<Part, Source> =
	| { readonly type: 'part-attached'; readonly name: BrnScrollAreaPartName; readonly part: Part }
	| { readonly type: 'part-detached'; readonly name: BrnScrollAreaPartName; readonly part: Part }
	| {
			readonly type: 'scrollbar-attached';
			readonly orientation: BrnOrientation;
			readonly part: Part;
			readonly keepMounted: boolean;
	  }
	| {
			readonly type: 'scrollbar-changed';
			readonly orientation: BrnOrientation;
			readonly part: Part;
			readonly keepMounted: boolean;
	  }
	| { readonly type: 'scrollbar-detached'; readonly part: Part }
	| {
			readonly type: 'thumb-attached';
			readonly orientation: BrnOrientation;
			readonly part: Part;
			readonly scrollbar: Part;
	  }
	| { readonly type: 'thumb-detached'; readonly part: Part }
	| { readonly type: 'threshold-changed' }
	| { readonly type: 'measured'; readonly measurement: BrnScrollAreaMeasurement }
	| { readonly type: 'scrolled'; readonly measurement: BrnScrollAreaMeasurement }
	| { readonly type: 'gesture-scrolled'; readonly position: BrnScrollAreaPosition }
	| { readonly type: 'hover-detected' }
	| { readonly type: 'viewport-interacted' }
	| {
			readonly type: 'pointer-moved';
			readonly pointerType: BrnPointerType;
			readonly inside: boolean;
	  }
	| { readonly type: 'pointer-pressed'; readonly pointerType: BrnPointerType }
	| { readonly type: 'pointer-left' }
	| {
			readonly type: 'track-pressed';
			readonly orientation: BrnOrientation;
			readonly pointer: BrnScrollAreaPointer;
			readonly onThumb: boolean;
			readonly holdsCapture: boolean;
			readonly measurement: BrnScrollAreaMeasurement;
	  }
	| {
			readonly type: 'thumb-pressed';
			readonly orientation: BrnOrientation;
			readonly pointer: BrnScrollAreaPointer;
			readonly holdsCapture: boolean;
			readonly measurement: BrnScrollAreaMeasurement;
	  }
	| {
			readonly type: 'thumb-moved';
			readonly pointer: BrnScrollAreaPointer;
			readonly measurement: BrnScrollAreaMeasurement;
			readonly source: Source;
	  }
	| { readonly type: 'pointer-released'; readonly pointerId: number }
	| { readonly type: 'pointer-cancelled'; readonly pointerId: number }
	| {
			readonly type: 'scrollbar-wheeled';
			readonly orientation: BrnOrientation;
			readonly delta: number;
			readonly ctrlKey: boolean;
			readonly measurement: BrnScrollAreaMeasurement;
			readonly source: Source;
	  }
	| { readonly type: 'scrollbar-mouse-pressed'; readonly source: Source }
	| { readonly type: 'wait-ended'; readonly wait: BrnScrollAreaWait<Part> }
	| { readonly type: 'destroyed' };

export type BrnScrollAreaOutsideEvent = never;

export type BrnScrollAreaMeasureTiming = 'now' | 'after-render';

export type BrnScrollAreaCommand<Part, Source> =
	| { readonly type: 'measure'; readonly timing: BrnScrollAreaMeasureTiming }
	| { readonly type: 'detect-hover'; readonly viewport: Part }
	| {
			readonly type: 'await-animations';
			readonly wait: Extract<BrnScrollAreaWait<Part>, { readonly kind: 'animations' }>;
	  }
	| { readonly type: 'start-timer'; readonly wait: BrnScrollAreaWait<Part>; readonly delay: BrnMs }
	| { readonly type: 'cancel-timer'; readonly wait: BrnScrollAreaWait<Part> }
	| {
			readonly type: 'scroll-viewport';
			readonly viewport: Part;
			readonly orientation: BrnOrientation;
			readonly to: BrnPx;
			readonly report: boolean;
	  }
	| { readonly type: 'set-snap'; readonly viewport: Part; readonly value: string }
	| { readonly type: 'capture-pointer'; readonly thumb: Part; readonly pointerId: number }
	| { readonly type: 'release-pointer'; readonly thumb: Part; readonly pointerId: number }
	| { readonly type: 'prevent-default'; readonly source: Source };

export interface BrnScrollAreaStep<Part, Source> {
	readonly state: BrnScrollAreaState<Part>;
	readonly commands: readonly BrnScrollAreaCommand<Part, Source>[];
}

export const BRN_SCROLL_AREA_NO_EDGES: BrnScrollAreaEdges = { xStart: false, xEnd: false, yStart: false, yEnd: false };

export function brnInitialScrollAreaState<Part>(): BrnScrollAreaLive<Part> {
	const zero: BrnScrollAreaSize = { width: BRN_SCROLL_AREA_ZERO, height: BRN_SCROLL_AREA_ZERO };
	return {
		kind: 'idle',
		parts: {
			viewport: null,
			corner: null,
			scrollbars: { horizontal: null, vertical: null },
			thumbs: { horizontal: null, vertical: null },
		},
		layout: 'unmeasured',
		hidden: { horizontal: true, vertical: true, corner: true },
		thumbSize: zero,
		cornerSize: zero,
		edges: BRN_SCROLL_AREA_NO_EDGES,
		overflow: { kind: 'unset' },
		placements: { horizontal: { kind: 'unplaced' }, vertical: { kind: 'unplaced' } },
		position: { x: BRN_SCROLL_AREA_ZERO, y: BRN_SCROLL_AREA_ZERO },
		hovering: false,
		pointer: 'mouse',
		source: { kind: 'programmatic' },
		activity: { horizontal: { kind: 'still' }, vertical: { kind: 'still' } },
		snap: { kind: 'kept' },
		scrollEnd: { kind: 'none' },
		timers: 0,
	};
}
