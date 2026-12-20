import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';

export type BrnOverlayTouch<Node, Overlay> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'started';
			readonly x: number;
			readonly y: number;
			readonly path: readonly Node[];
			readonly open: readonly Overlay[];
	  };

export interface BrnOverlayTouchStarted<Node, Overlay> {
	readonly fingers: number;
	readonly x: number;
	readonly y: number;
	readonly path: readonly Node[];
	readonly open: readonly Overlay[];
}

export interface BrnOverlayTouchMoved {
	readonly fingers: number;
	readonly x: number;
	readonly y: number;
}

export type BrnOverlayTouchDrag<Node, Overlay> = Extract<BrnOverlayTouch<Node, Overlay>, { readonly kind: 'started' }>;

export interface BrnOverlayTouchStep<Node, Overlay> {
	readonly touch: BrnOverlayTouch<Node, Overlay>;
	readonly dragged: BrnOverlayTouchDrag<Node, Overlay> | null;
}

const TOUCH_DRAG_DISMISS: BrnPx = brnPx(10);
const NO_TOUCH = { kind: 'none' } as const;

export function brnOverlayTouchStarted<Node, Overlay>(
	started: BrnOverlayTouchStarted<Node, Overlay>,
): BrnOverlayTouch<Node, Overlay> {
	if (started.fingers !== 1) return NO_TOUCH;
	return { kind: 'started', x: started.x, y: started.y, path: started.path, open: started.open };
}

export function brnOverlayTouchMoved<Node, Overlay>(
	touch: BrnOverlayTouch<Node, Overlay>,
	moved: BrnOverlayTouchMoved,
): BrnOverlayTouchStep<Node, Overlay> {
	switch (touch.kind) {
		case 'none': {
			return { touch, dragged: null };
		}
		case 'started': {
			if (moved.fingers !== 1) return { touch: NO_TOUCH, dragged: null };
			const far = Math.hypot(moved.x - touch.x, moved.y - touch.y) > TOUCH_DRAG_DISMISS;
			return far ? { touch: NO_TOUCH, dragged: touch } : { touch, dragged: null };
		}
	}
}
