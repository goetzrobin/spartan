import type { BrnOverlayPressSpot, BrnOverlayPressState } from './brn-overlay-press';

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

export function brnOverlayPressedOn<Node, Overlay, Press>(
	state: BrnOverlayPressState<Node, Overlay, Press>,
): BrnOverlayPressSpot {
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
