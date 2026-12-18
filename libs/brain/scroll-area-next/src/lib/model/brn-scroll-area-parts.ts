import type { BrnOrientation } from '@spartan-ng/brain/core';
import { type BrnScrollAreaLiveStep, brnScrollAreaUnchanged } from './brn-scroll-area-activity';
import type { BrnScrollAreaLive, BrnScrollAreaPartName, BrnScrollAreaParts } from './brn-scroll-area-model';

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
			const step = withParts<Part, Source>(state, { ...state.parts, viewport: part });
			return {
				state: step.state,
				commands: [
					...step.commands,
					{ type: 'detect-hover', viewport: part },
					{ type: 'await-animations', viewport: part },
				],
			};
		}
		case 'corner': {
			return withParts(state, { ...state.parts, corner: part });
		}
	}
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

export function brnScrollAreaScrollbarDetached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.parts.scrollbars[orientation]?.part !== part) return brnScrollAreaUnchanged(state);
	const scrollbars = { ...state.parts.scrollbars, [orientation]: null };
	return { state: { ...state, parts: { ...state.parts, scrollbars } }, commands: [] };
}

export function brnScrollAreaThumbAttached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	return withParts(state, { ...state.parts, thumbs: { ...state.parts.thumbs, [orientation]: part } });
}

export function brnScrollAreaThumbDetached<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	part: Part,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.parts.thumbs[orientation] !== part) return brnScrollAreaUnchanged(state);
	const thumbs = { ...state.parts.thumbs, [orientation]: null };
	return { state: { ...state, parts: { ...state.parts, thumbs } }, commands: [] };
}
