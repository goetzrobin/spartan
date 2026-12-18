import type { BrnPx, BrnTextDirection } from '@spartan-ng/brain/core';
import type {
	BrnScrollAreaContext,
	BrnScrollAreaHidden,
	BrnScrollAreaLive,
	BrnScrollAreaShared,
	BrnScrollAreaThumbPlacement,
} from './brn-scroll-area-model';
import { brnScrollAreaPixels } from './brn-scroll-area-pixels';
import type { BrnScrollAreaAxisProbe, BrnScrollAreaMeasurement } from './brn-scroll-area-probe';

export const BRN_SCROLL_AREA_EDGE_TOLERANCE = 1;

export function brnScrollAreaClamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

export function brnScrollAreaNormalizedOffset(value: number, max: number): number {
	if (max <= 0) return 0;
	const clamped = brnScrollAreaClamp(value, 0, max);
	const nearStart = clamped <= BRN_SCROLL_AREA_EDGE_TOLERANCE;
	const nearEnd = max - clamped <= BRN_SCROLL_AREA_EDGE_TOLERANCE;
	if (nearStart && nearEnd) return clamped <= max - clamped ? 0 : max;
	if (nearStart) return 0;
	if (nearEnd) return max;
	return clamped;
}

interface BrnScrollAreaAxisInput {
	readonly scroll: number;
	readonly viewportSize: number;
	readonly contentSize: number;
	readonly probe: BrnScrollAreaAxisProbe | null;
	readonly rtl: boolean;
	readonly hidden: boolean;
	readonly cornerOffset: BrnPx;
	readonly minThumbSize: number;
	readonly previous: BrnScrollAreaThumbPlacement;
}

interface BrnScrollAreaAxisResult {
	readonly thumbSize: BrnPx;
	readonly fromStart: BrnPx;
	readonly fromEnd: BrnPx;
	readonly placement: BrnScrollAreaThumbPlacement;
}

function brnScrollAreaPlacement(input: BrnScrollAreaAxisInput, size: number): BrnScrollAreaThumbPlacement {
	const { probe } = input;
	if (probe === null) return input.previous;
	const { thumb } = probe;
	if (thumb === null) return input.previous;
	const maxScroll = Math.max(0, input.contentSize - input.viewportSize);
	const fromStart = input.rtl ? -input.scroll : input.scroll;
	const maxThumbOffset = probe.track.size - size - probe.track.padding - thumb.margin;
	const clamped = brnScrollAreaClamp(fromStart, 0, maxScroll);
	const overscroll = fromStart - clamped;
	const shrunk = Math.max(input.minThumbSize, (size * input.contentSize) / (input.contentSize + Math.abs(overscroll)));
	const offset = (maxScroll ? (clamped / maxScroll) * maxThumbOffset : 0) + (overscroll > 0 ? size - shrunk : 0);
	return {
		kind: 'placed',
		translate: brnScrollAreaPixels(input.rtl ? -offset : offset),
		shrunk: overscroll ? brnScrollAreaPixels(shrunk) : null,
	};
}

function brnScrollAreaAxis(input: BrnScrollAreaAxisInput): BrnScrollAreaAxisResult {
	const { probe } = input;
	const trackSize = probe?.track.size ?? 0;
	const ratio = input.viewportSize / input.contentSize;
	const maxScroll = Math.max(0, input.contentSize - input.viewportSize);
	const fromStart = input.hidden
		? 0
		: brnScrollAreaNormalizedOffset(input.rtl ? -input.scroll : input.scroll, maxScroll);
	const padding = probe?.track.padding ?? 0;
	const margin = probe?.thumb?.margin ?? 0;
	const ideal = (input.hidden ? 0 : input.viewportSize) - padding - margin;
	const maxSize = probe === null ? ideal : Math.min(trackSize - input.cornerOffset, ideal);
	const size = Math.max(input.minThumbSize, maxSize * ratio);
	return {
		thumbSize: brnScrollAreaPixels(size),
		fromStart: brnScrollAreaPixels(fromStart),
		fromEnd: brnScrollAreaPixels(input.hidden ? 0 : maxScroll - fromStart),
		placement: brnScrollAreaPlacement(input, size),
	};
}

export function brnScrollAreaHiddenOf(measurement: BrnScrollAreaMeasurement): BrnScrollAreaHidden | null {
	const viewport = measurement.viewport;
	if (viewport === null) return null;
	const vertical = viewport.clientHeight >= viewport.scrollHeight;
	const horizontal = viewport.clientWidth >= viewport.scrollWidth;
	return { horizontal, vertical };
}

export function brnScrollAreaCornerHidden(hidden: BrnScrollAreaHidden): boolean {
	return hidden.horizontal || hidden.vertical;
}

export function brnScrollAreaSameHidden(a: BrnScrollAreaHidden, b: BrnScrollAreaHidden): boolean {
	return a.horizontal === b.horizontal && a.vertical === b.vertical;
}

export function brnScrollAreaIsRtl(direction: BrnTextDirection): boolean {
	return direction === 'rtl';
}

export function brnScrollAreaMeasured<Part>(
	state: BrnScrollAreaLive<Part>,
	measurement: BrnScrollAreaMeasurement,
	context: BrnScrollAreaContext,
): BrnScrollAreaLive<Part> {
	const viewport = measurement.viewport;
	const hidden = brnScrollAreaHiddenOf(measurement);
	if (viewport === null || hidden === null) return state;
	if (viewport.scrollHeight === 0 || viewport.scrollWidth === 0) return { ...state, layout: 'measured' };
	const cornerHidden = brnScrollAreaCornerHidden(hidden);
	const cornerWidth = cornerHidden ? 0 : (measurement.axes.vertical?.track.thickness ?? 0);
	const cornerHeight = cornerHidden ? 0 : (measurement.axes.horizontal?.track.thickness ?? 0);
	const unsized = state.cornerSize.width === 0 && state.cornerSize.height === 0;
	const shared = { minThumbSize: context.minThumbSize };
	const vertical = brnScrollAreaAxis({
		...shared,
		scroll: viewport.scrollTop,
		viewportSize: viewport.clientHeight,
		contentSize: viewport.scrollHeight,
		probe: measurement.axes.vertical,
		rtl: false,
		hidden: hidden.vertical,
		cornerOffset: brnScrollAreaPixels(unsized ? cornerHeight : 0),
		previous: state.placements.vertical,
	});
	const horizontal = brnScrollAreaAxis({
		...shared,
		scroll: viewport.scrollLeft,
		viewportSize: viewport.clientWidth,
		contentSize: viewport.scrollWidth,
		probe: measurement.axes.horizontal,
		rtl: brnScrollAreaIsRtl(measurement.direction),
		hidden: hidden.horizontal,
		cornerOffset: brnScrollAreaPixels(unsized ? cornerWidth : 0),
		previous: state.placements.horizontal,
	});
	const cornerRendered = state.parts.corner !== null && !brnScrollAreaCornerHidden(state.hidden);
	return {
		...state,
		layout: 'measured',
		hidden,
		thumbSize: { width: horizontal.thumbSize, height: vertical.thumbSize },
		cornerSize: cornerRendered
			? { width: brnScrollAreaPixels(cornerWidth), height: brnScrollAreaPixels(cornerHeight) }
			: state.cornerSize,
		overflow: {
			kind: 'set',
			xStart: horizontal.fromStart,
			xEnd: horizontal.fromEnd,
			yStart: vertical.fromStart,
			yEnd: vertical.fromEnd,
		},
		placements: { horizontal: horizontal.placement, vertical: vertical.placement },
	};
}

export function brnScrollAreaShared<Part>(state: BrnScrollAreaLive<Part>): BrnScrollAreaShared<Part> {
	return {
		parts: state.parts,
		layout: state.layout,
		hidden: state.hidden,
		thumbSize: state.thumbSize,
		cornerSize: state.cornerSize,
		overflow: state.overflow,
		placements: state.placements,
		position: state.position,
		hovering: state.hovering,
		pointer: state.pointer,
		source: state.source,
		activity: state.activity,
		snap: state.snap,
		scrollEnd: state.scrollEnd,
		timers: state.timers,
	};
}

export function brnScrollAreaUserScrolling<Part>(state: BrnScrollAreaLive<Part>): boolean {
	return state.pointer === 'touch' || state.source.kind === 'user';
}
