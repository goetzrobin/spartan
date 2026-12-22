import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';

export interface BrnOverlayTouchStart<Node, Overlay> {
	readonly x: BrnPx;
	readonly y: BrnPx;
	readonly path: readonly Node[];
	readonly open: readonly Overlay[];
}

export type BrnOverlayTouch<Node, Overlay> =
	| { readonly kind: 'none' }
	| ({ readonly kind: 'started' } & BrnOverlayTouchStart<Node, Overlay>)
	| ({
			readonly kind: 'watched';
			readonly sloppy: readonly Overlay[];
			readonly lift: BrnOverlayTouchLift;
			readonly hold: BrnOverlayTouchHold;
	  } & BrnOverlayTouchStart<Node, Overlay>)
	| { readonly kind: 'lifted'; readonly sloppy: readonly Overlay[] };

export type BrnOverlayTouchLift = 'keeps' | 'closes';

export type BrnOverlayTouchHold = 'short' | 'long';

export interface BrnOverlayTouchStarted<Node, Overlay> extends BrnOverlayTouchStart<Node, Overlay> {
	readonly fingers: number;
	readonly sloppy: readonly Overlay[];
}

export interface BrnOverlayTouchMoved {
	readonly fingers: number;
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnOverlayTouchStep<Node, Overlay> {
	readonly touch: BrnOverlayTouch<Node, Overlay>;
	readonly ended: BrnOverlayTouchStart<Node, Overlay> | null;
}

const TOUCH_DRAG_DISMISS: BrnPx = brnPx(10);
const TOUCH_LIFT_DISMISS: BrnPx = brnPx(5);
const NO_TOUCH = { kind: 'none' } as const;

export function brnOverlayTouchStarted<Node, Overlay>(
	started: BrnOverlayTouchStarted<Node, Overlay>,
): BrnOverlayTouch<Node, Overlay> {
	if (started.fingers !== 1) return NO_TOUCH;
	const { x, y, path, open, sloppy } = started;
	if (sloppy.length === 0) return { kind: 'started', x, y, path, open };
	return { kind: 'watched', x, y, path, open, sloppy, lift: 'keeps', hold: 'short' };
}

export function brnOverlayTouchMoved<Node, Overlay>(
	touch: BrnOverlayTouch<Node, Overlay>,
	moved: BrnOverlayTouchMoved,
): BrnOverlayTouchStep<Node, Overlay> {
	switch (touch.kind) {
		case 'none':
		case 'lifted': {
			return { touch, ended: null };
		}
		case 'started':
		case 'watched': {
			if (moved.fingers !== 1) return { touch: NO_TOUCH, ended: null };
			const distance = Math.hypot(moved.x - touch.x, moved.y - touch.y);
			if (distance > TOUCH_DRAG_DISMISS) return { touch: NO_TOUCH, ended: touch };
			if (touch.kind === 'started' || distance <= TOUCH_LIFT_DISMISS) return { touch, ended: null };
			return { touch: { ...touch, lift: 'closes' }, ended: null };
		}
	}
}

export function brnOverlayTouchEnded<Node, Overlay>(
	touch: BrnOverlayTouch<Node, Overlay>,
	remaining: number,
): BrnOverlayTouchStep<Node, Overlay> {
	switch (touch.kind) {
		case 'none':
		case 'started':
		case 'lifted': {
			return { touch, ended: null };
		}
		case 'watched': {
			if (remaining !== 0) return { touch: NO_TOUCH, ended: null };
			switch (touch.lift) {
				case 'keeps': {
					return { touch: { kind: 'lifted', sloppy: touch.sloppy }, ended: null };
				}
				case 'closes': {
					return { touch: NO_TOUCH, ended: touch };
				}
			}
		}
	}
}

export function brnOverlayTouchHeld<Node, Overlay>(
	touch: BrnOverlayTouch<Node, Overlay>,
): BrnOverlayTouch<Node, Overlay> {
	switch (touch.kind) {
		case 'none':
		case 'started':
		case 'lifted': {
			return touch;
		}
		case 'watched': {
			return { ...touch, lift: 'keeps', hold: 'long' };
		}
	}
}

export function brnOverlayTouchWithout<Node, Overlay>(
	touch: BrnOverlayTouch<Node, Overlay>,
	reopened: Overlay,
): BrnOverlayTouch<Node, Overlay> {
	const others = (overlay: Overlay) => overlay !== reopened;
	switch (touch.kind) {
		case 'none': {
			return touch;
		}
		case 'started': {
			return { ...touch, open: touch.open.filter(others) };
		}
		case 'watched': {
			return { ...touch, open: touch.open.filter(others), sloppy: touch.sloppy.filter(others) };
		}
		case 'lifted': {
			return { ...touch, sloppy: touch.sloppy.filter(others) };
		}
	}
}

export function brnOverlayTapped<Node, Overlay>(touch: BrnOverlayTouch<Node, Overlay>): readonly Overlay[] {
	switch (touch.kind) {
		case 'none':
		case 'started': {
			return [];
		}
		case 'lifted': {
			return touch.sloppy;
		}
		case 'watched': {
			return touch.hold === 'short' ? touch.sloppy : [];
		}
	}
}
