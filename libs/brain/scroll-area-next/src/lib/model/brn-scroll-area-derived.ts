import type { BrnOrientation } from '@spartan-ng/brain/core';
import type {
	BrnScrollAreaEdges,
	BrnScrollAreaHidden,
	BrnScrollAreaLive,
	BrnScrollAreaOverflow,
	BrnScrollAreaSize,
	BrnScrollAreaState,
	BrnScrollAreaThumbPlacement,
} from './brn-scroll-area-model';
import { BRN_SCROLL_AREA_NO_EDGES, brnInitialScrollAreaState } from './brn-scroll-area-model';

const RESTING: BrnScrollAreaLive<never> = brnInitialScrollAreaState<never>();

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

export function brnScrollAreaEdges<Part>(state: BrnScrollAreaState<Part>): BrnScrollAreaEdges {
	return state.kind === 'destroyed' ? BRN_SCROLL_AREA_NO_EDGES : state.edges;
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
	return liveOf(state).cornerSize;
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
	return !brnScrollAreaHidden(state).corner;
}

export function brnScrollAreaFocusable<Part>(state: BrnScrollAreaState<Part>): boolean {
	const hidden = brnScrollAreaHidden(state);
	return !(hidden.horizontal && hidden.vertical);
}

export function brnScrollAreaDragging<Part>(state: BrnScrollAreaState<Part>): {
	readonly pointerId: number;
	readonly orientation: BrnOrientation;
} | null {
	return state.kind === 'dragging' ? { pointerId: state.pointerId, orientation: state.orientation } : null;
}
