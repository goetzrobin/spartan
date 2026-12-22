import type { BrnMs, BrnOrientation } from '@spartan-ng/brain/core';
import { type BrnScrollAreaLiveStep, brnScrollAreaUnchanged } from './brn-scroll-area-activity';
import type {
	BrnScrollAreaLive,
	BrnScrollAreaPair,
	BrnScrollAreaPartName,
	BrnScrollAreaParts,
} from './brn-scroll-area-model';

function withParts<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	parts: BrnScrollAreaParts<Part>,
): BrnScrollAreaLiveStep<Part, Source> {
	return { state: { ...state, parts }, commands: [{ type: 'measure', timing: 'after-render' }] };
}

export function brnScrollAreaPartAttached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	name: BrnScrollAreaPartName,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	switch (name) {
		case 'viewport': {
			return withParts(state, { ...state.parts, viewport: part });
		}
		case 'corner': {
			return withParts(state, { ...state.parts, corner: part });
		}
	}
}

export function brnScrollAreaViewportMounted<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	viewport: Part,
	animationsDelay: BrnMs,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.parts.viewport !== viewport) return brnScrollAreaUnchanged(state);
	return {
		state,
		commands: [
			{ type: 'probe-hover', viewport },
			{ type: 'start-timer', wait: { kind: 'animations-delay', viewport }, delay: animationsDelay },
		],
	};
}

export function brnScrollAreaPartDetached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	name: BrnScrollAreaPartName,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.parts[name] !== part) return brnScrollAreaUnchanged(state);
	return { state: { ...state, parts: { ...state.parts, [name]: null } }, commands: [] };
}

export function brnScrollAreaScrollbarAttached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	part: Part,
	keepMounted: boolean,
): BrnScrollAreaLiveStep<Part, Source> {
	const scrollbars = { ...state.parts.scrollbars, [orientation]: { part, keepMounted } };
	return withParts(state, { ...state.parts, scrollbars });
}

function withoutThumb<Part>(state: BrnScrollAreaLive<Part>, orientation: BrnOrientation): BrnScrollAreaLive<Part> {
	if (state.kind !== 'dragging' || state.orientation !== orientation) return state;
	return state.capture.kind === 'not-requested' ? state : { ...state, capture: { kind: 'lost' } };
}

function holding<Part>(pair: BrnScrollAreaPair<{ readonly part: Part } | null>, part: Part): BrnOrientation | null {
	if (pair.horizontal?.part === part) return 'horizontal';
	if (pair.vertical?.part === part) return 'vertical';
	return null;
}

export function brnScrollAreaScrollbarChanged<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	part: Part,
	keepMounted: boolean,
): BrnScrollAreaLiveStep<Part, Source> {
	const before = holding(state.parts.scrollbars, part);
	if (before === null) return brnScrollAreaUnchanged(state);
	const cleared = { ...state.parts.scrollbars, [before]: null };
	const scrollbars = { ...cleared, [orientation]: { part, keepMounted } };
	const thumb = state.parts.thumbs[before];
	const moved = thumb?.scrollbar === part && before !== orientation;
	const thumbs = moved ? { ...state.parts.thumbs, [before]: null, [orientation]: thumb } : state.parts.thumbs;
	return withParts(moved ? withoutThumb(state, before) : state, { ...state.parts, scrollbars, thumbs });
}

export function brnScrollAreaScrollbarDetached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	const orientation = holding(state.parts.scrollbars, part);
	if (orientation === null) return brnScrollAreaUnchanged(state);
	const scrollbars = { ...state.parts.scrollbars, [orientation]: null };
	return { state: { ...state, parts: { ...state.parts, scrollbars } }, commands: [] };
}

export function brnScrollAreaThumbAttached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	part: Part,
	scrollbar: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	return withParts(state, { ...state.parts, thumbs: { ...state.parts.thumbs, [orientation]: { part, scrollbar } } });
}

export function brnScrollAreaThumbDetached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	const orientation = holding(state.parts.thumbs, part);
	if (orientation === null) return brnScrollAreaUnchanged(state);
	const thumbs = { ...state.parts.thumbs, [orientation]: null };
	return { state: { ...withoutThumb(state, orientation), parts: { ...state.parts, thumbs } }, commands: [] };
}
