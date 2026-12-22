import type { BrnOverlayClickSource, BrnOverlayPressSpot, BrnOverlayPressState } from './brn-overlay-press';

export function brnOverlayPressPath<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
): readonly Node[] | null {
	switch (state.pointer.kind) {
		case 'down':
		case 'released': {
			return state.pointer.path;
		}
		case 'idle':
		case 'canceled': {
			return null;
		}
	}
}

export function brnOverlayPressCause<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
): Press | null {
	return state.pointer.kind === 'down' ? state.pointer.press : null;
}

export function brnOverlayPresentFor<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	overlay: Overlay,
): readonly Node[] | null {
	return state.pages.find((page) => page.overlay === overlay)?.present ?? null;
}

function pressedOn<Node, Overlay, Press>(state: BrnOverlayPressState<Node, Overlay, Press>): BrnOverlayPressSpot {
	switch (state.pointer.kind) {
		case 'down':
		case 'released': {
			return state.pointer.on;
		}
		case 'idle':
		case 'canceled': {
			return 'content';
		}
	}
}

export function brnOverlayClickedOn<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
	from: BrnOverlayClickSource,
): BrnOverlayPressSpot {
	switch (from) {
		case 'pointer': {
			return pressedOn(state);
		}
		case 'nothing': {
			return 'content';
		}
	}
}
