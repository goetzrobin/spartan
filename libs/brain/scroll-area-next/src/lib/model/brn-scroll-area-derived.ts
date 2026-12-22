import type { BrnOrientation } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';
import { brnScrollAreaCornerHidden } from './brn-scroll-area-geometry';
import type {
	BrnScrollAreaEdges,
	BrnScrollAreaHidden,
	BrnScrollAreaLive,
	BrnScrollAreaOverflow,
	BrnScrollAreaSize,
	BrnScrollAreaState,
	BrnScrollAreaThreshold,
	BrnScrollAreaThumbPlacement,
} from './brn-scroll-area-model';
import { BRN_SCROLL_AREA_NO_EDGES, brnInitialScrollAreaState } from './brn-scroll-area-model';

const RESTING: BrnScrollAreaLive<never> = brnInitialScrollAreaState<never>();
const UNSIZED: BrnScrollAreaSize = { width: brnPx(0), height: brnPx(0) };

function liveOf<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaLive<Part> | BrnScrollAreaLive<never> {
	return state.kind === 'destroyed' ? RESTING : state;
}

export function brnScrollAreaScrolling<Part>(state: BrnScrollAreaState<Part>, orientation: BrnOrientation): boolean {
	return liveOf(state).activity[orientation].kind === 'scrolling';
}

export function brnScrollAreaAnyScrolling<Part>(state: BrnScrollAreaState<Part>): boolean {
	return brnScrollAreaScrolling(state, 'horizontal') || brnScrollAreaScrolling(state, 'vertical');
}

export function brnScrollAreaHidden<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaHidden {
	return liveOf(state).hidden;
}

export function brnScrollAreaEdges<Part>(
	state: BrnScrollAreaState<Part>,
	threshold: BrnScrollAreaThreshold,
): BrnScrollAreaEdges {
	const overflow = brnScrollAreaOverflow(state);
	if (overflow.kind === 'unset') return BRN_SCROLL_AREA_NO_EDGES;
	const hidden = brnScrollAreaHidden(state);
	return {
		xStart: !hidden.horizontal && overflow.xStart > threshold.xStart,
		xEnd: !hidden.horizontal && overflow.xEnd > threshold.xEnd,
		yStart: !hidden.vertical && overflow.yStart > threshold.yStart,
		yEnd: !hidden.vertical && overflow.yEnd > threshold.yEnd,
	};
}

export function brnScrollAreaHovering<Part>(state: BrnScrollAreaState<Part>): boolean {
	return liveOf(state).hovering;
}

export function brnScrollAreaMeasuredOnce<Part>(state: BrnScrollAreaState<Part>): boolean {
	return liveOf(state).layout === 'measured';
}

export function brnScrollAreaThumbSize<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaSize {
	return liveOf(state).thumbSize;
}

export function brnScrollAreaCornerSize<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaSize {
	const corner = liveOf(state).corner;
	return corner.kind === 'sized' ? corner : UNSIZED;
}

export function brnScrollAreaOverflow<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaOverflow {
	return liveOf(state).overflow;
}

export function brnScrollAreaPlacement<Part>(
	state: BrnScrollAreaState<Part>,
	orientation: BrnOrientation,
): BrnScrollAreaThumbPlacement {
	return liveOf(state).placements[orientation];
}

export function brnScrollAreaKeepMounted<Part>(state: BrnScrollAreaState<Part>, orientation: BrnOrientation): boolean {
	return liveOf(state).parts.scrollbars[orientation]?.keepMounted ?? false;
}

export function brnScrollAreaScrollbarRendered<Part>(
	state: BrnScrollAreaState<Part>,
	orientation: BrnOrientation,
): boolean {
	return brnScrollAreaKeepMounted(state, orientation) || !brnScrollAreaHidden(state)[orientation];
}

export function brnScrollAreaCornerRendered<Part>(state: BrnScrollAreaState<Part>): boolean {
	return !brnScrollAreaCornerHidden(brnScrollAreaHidden(state));
}

export function brnScrollAreaFocusable<Part>(state: BrnScrollAreaState<Part>): boolean {
	const hidden = brnScrollAreaHidden(state);
	return !(hidden.horizontal && hidden.vertical);
}

export function brnScrollAreaTrackHidden<Part>(state: BrnScrollAreaState<Part>, orientation: BrnOrientation): boolean {
	return !brnScrollAreaMeasuredOnce(state) && !brnScrollAreaKeepMounted(state, orientation);
}

export interface BrnScrollAreaCapturing<Part> {
	readonly thumb: Part;
	readonly pointerId: number;
}

export function brnScrollAreaCapturing<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaCapturing<Part> | null {
	if (state.kind !== 'dragging' || state.capture.kind === 'not-requested') return null;
	const thumb = state.parts.thumbs[state.orientation];
	return thumb === null ? null : { thumb: thumb.part, pointerId: state.pointerId };
}
