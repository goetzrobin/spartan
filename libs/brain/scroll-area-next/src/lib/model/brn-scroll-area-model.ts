import type { BrnMs, BrnOrientation, BrnPointerType, BrnPx } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnScrollAreaMeasurement, BrnScrollAreaPointer, BrnScrollAreaReading } from './brn-scroll-area-probe';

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

export type BrnScrollAreaScrollSource =
	| { readonly kind: 'programmatic' }
	| { readonly kind: 'user' }
	| { readonly kind: 'touch' }
	| { readonly kind: 'touch-user' };

export type BrnScrollAreaCornerSizing =
	{ readonly kind: 'unsized' } | { readonly kind: 'sized'; readonly width: BrnPx; readonly height: BrnPx };

export type BrnScrollAreaScrollEnd =
	{ readonly kind: 'none' } | { readonly kind: 'pending'; readonly wait: BrnScrollAreaScrollEndWait };

export type BrnScrollAreaSnap = { readonly kind: 'kept' } | { readonly kind: 'suspended'; readonly saved: string };

export type BrnScrollAreaLayout = 'unmeasured' | 'measured';

export interface BrnScrollAreaShared<Part> {
	readonly parts: BrnScrollAreaParts<Part>;
	readonly layout: BrnScrollAreaLayout;
	readonly hidden: BrnScrollAreaHidden;
	readonly thumbSize: BrnScrollAreaSize;
	readonly corner: BrnScrollAreaCornerSizing;
	readonly overflow: BrnScrollAreaOverflow;
	readonly placements: BrnScrollAreaPair<BrnScrollAreaThumbPlacement>;
	readonly position: BrnScrollAreaPosition;
	readonly hovering: boolean;
	readonly source: BrnScrollAreaScrollSource;
	readonly activity: BrnScrollAreaPair<BrnScrollAreaActivity>;
	readonly scrollEnd: BrnScrollAreaScrollEnd;
	readonly timers: number;
}

export type BrnScrollAreaStartScroll =
	{ readonly kind: 'awaiting-report' } | { readonly kind: 'reported'; readonly scroll: BrnPx };

export type BrnScrollAreaCapture =
	| { readonly kind: 'not-requested' }
	| { readonly kind: 'requested' }
	| { readonly kind: 'held' }
	| { readonly kind: 'lost' };

export interface BrnScrollAreaDrag {
	readonly pointerId: number;
	readonly orientation: BrnOrientation;
	readonly startPointer: BrnPx;
	readonly startScroll: BrnScrollAreaStartScroll;
	readonly capture: BrnScrollAreaCapture;
	readonly snap: BrnScrollAreaSnap;
}

export type BrnScrollAreaPhase = { readonly kind: 'idle' } | ({ readonly kind: 'dragging' } & BrnScrollAreaDrag);

export type BrnScrollAreaLive<Part> = BrnScrollAreaPhase & BrnScrollAreaShared<Part>;

export type BrnScrollAreaState<Part> = BrnScrollAreaLive<Part> | { readonly kind: 'destroyed' };

export interface BrnScrollAreaContext {
	readonly scrollTimeout: BrnMs;
	readonly scrollEndDelay: BrnMs;
	readonly animationsDelay: BrnMs;
	readonly minThumbSize: BrnPx;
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
	| { readonly type: 'measured'; readonly reading: BrnScrollAreaReading }
	| { readonly type: 'scrolled'; readonly reading: BrnScrollAreaReading }
	| { readonly type: 'gesture-scrolled'; readonly position: BrnScrollAreaPosition }
	| { readonly type: 'viewport-mounted'; readonly viewport: Part }
	| { readonly type: 'hover-probed'; readonly viewport: Part; readonly hovering: boolean }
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
			readonly measurement: BrnScrollAreaMeasurement;
	  }
	| {
			readonly type: 'thumb-pressed';
			readonly orientation: BrnOrientation;
			readonly pointer: BrnScrollAreaPointer;
			readonly measurement: BrnScrollAreaMeasurement;
	  }
	| { readonly type: 'thumb-moved'; readonly pointer: BrnScrollAreaPointer; readonly source: Source }
	| {
			readonly type: 'drag-measured';
			readonly pointer: BrnScrollAreaPointer;
			readonly measurement: BrnScrollAreaMeasurement;
			readonly source: Source;
	  }
	| { readonly type: 'capture-gained'; readonly thumb: Part; readonly pointerId: number }
	| { readonly type: 'capture-lost'; readonly thumb: Part; readonly pointerId: number }
	| {
			readonly type: 'capture-read';
			readonly thumb: Part;
			readonly pointerId: number;
			readonly held: boolean;
	  }
	| { readonly type: 'pointer-released'; readonly pointerId: number }
	| { readonly type: 'pointer-cancelled'; readonly pointerId: number }
	| {
			readonly type: 'scrollbar-wheeled';
			readonly orientation: BrnOrientation;
			readonly delta: BrnPx;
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
	| { readonly type: 'measure-drag'; readonly pointer: BrnScrollAreaPointer; readonly source: Source }
	| { readonly type: 'probe-hover'; readonly viewport: Part }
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
	const zero: BrnScrollAreaSize = { width: brnPx(0), height: brnPx(0) };
	return {
		kind: 'idle',
		parts: {
			viewport: null,
			corner: null,
			scrollbars: { horizontal: null, vertical: null },
			thumbs: { horizontal: null, vertical: null },
		},
		layout: 'unmeasured',
		hidden: { horizontal: true, vertical: true },
		thumbSize: zero,
		corner: { kind: 'unsized' },
		overflow: { kind: 'unset' },
		placements: { horizontal: { kind: 'unplaced' }, vertical: { kind: 'unplaced' } },
		position: { x: brnPx(0), y: brnPx(0) },
		hovering: false,
		source: { kind: 'programmatic' },
		activity: { horizontal: { kind: 'still' }, vertical: { kind: 'still' } },
		scrollEnd: { kind: 'none' },
		timers: 0,
	};
}
