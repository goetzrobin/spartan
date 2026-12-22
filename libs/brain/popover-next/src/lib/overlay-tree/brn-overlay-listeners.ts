export interface BrnOverlayListeners {
	readonly pointerDown: (event: PointerEvent) => void;
	readonly mouseDown: (event: MouseEvent) => void;
	readonly pointerEnd: (event: PointerEvent | MouseEvent) => void;
	readonly click: (event: MouseEvent) => void;
	readonly touchStart: (event: TouchEvent) => void;
	readonly touchMove: (event: TouchEvent) => void;
	readonly touchEnd: (event: TouchEvent) => void;
	readonly keyDown: (event: KeyboardEvent) => void;
	readonly focusIn: (event: FocusEvent) => void;
}

type Entry = readonly [type: string, listener: EventListener, options: AddEventListenerOptions];

const CAPTURE = { capture: true };
const TOUCH = { capture: true, passive: true };
const BUBBLE = { capture: false };

function entries(listeners: BrnOverlayListeners): readonly Entry[] {
	return [
		['pointerdown', listeners.pointerDown as EventListener, CAPTURE],
		['mousedown', listeners.mouseDown as EventListener, CAPTURE],
		['pointerup', listeners.pointerEnd as EventListener, CAPTURE],
		['mouseup', listeners.pointerEnd as EventListener, CAPTURE],
		['pointercancel', listeners.pointerEnd as EventListener, CAPTURE],
		['click', listeners.click as EventListener, CAPTURE],
		['touchstart', listeners.touchStart as EventListener, TOUCH],
		['touchmove', listeners.touchMove as EventListener, TOUCH],
		['touchend', listeners.touchEnd as EventListener, TOUCH],
		['keydown', listeners.keyDown as EventListener, BUBBLE],
		['focusin', listeners.focusIn as EventListener, BUBBLE],
	];
}

export function brnListenOn(target: Document | ShadowRoot, listeners: BrnOverlayListeners): void {
	for (const [type, listener, options] of entries(listeners)) target.addEventListener(type, listener, options);
}

export function brnUnlistenOn(target: Document | ShadowRoot, listeners: BrnOverlayListeners): void {
	for (const [type, listener, options] of entries(listeners)) target.removeEventListener(type, listener, options);
}
