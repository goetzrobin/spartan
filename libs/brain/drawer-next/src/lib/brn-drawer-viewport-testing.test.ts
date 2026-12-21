export interface TouchPoint {
	readonly clientX: number;
	readonly clientY: number;
}

type TouchType = 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel';

export function fireTouch(
	target: Element,
	type: TouchType,
	points: readonly TouchPoint[],
	cancelable = true,
	timeStamp?: number,
): boolean {
	const touches = points.map((point) => new Touch({ identifier: 1, target, ...point }));
	const ending = type === 'touchend' || type === 'touchcancel';
	const event = new TouchEvent(type, {
		bubbles: true,
		cancelable,
		composed: true,
		touches: ending ? [] : touches,
		targetTouches: ending ? [] : touches,
		changedTouches: touches,
	});
	if (timeStamp !== undefined) Object.defineProperty(event, 'timeStamp', { value: timeStamp });
	return target.dispatchEvent(event);
}

export interface MousePoint {
	readonly x: number;
	readonly y: number;
	readonly pointerId?: number;
	readonly pointerType?: string;
	readonly buttons?: number;
}

type PointerType = 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel';

export function firePointerAt(target: Element, type: PointerType, point: MousePoint): boolean {
	const pressed = type === 'pointerdown' || type === 'pointermove';
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		pointerId: point.pointerId ?? 1,
		pointerType: point.pointerType ?? 'mouse',
		button: type === 'pointermove' ? -1 : 0,
		buttons: point.buttons ?? (pressed ? 1 : 0),
		clientX: point.x,
		clientY: point.y,
	});
	return target.dispatchEvent(event);
}

export function pointHitsAt(hit: (x: number, y: number) => Element | null): () => void {
	const original = document.elementFromPoint.bind(document);
	document.elementFromPoint = hit;
	return () => {
		document.elementFromPoint = original;
	};
}

export function fakeScroll(element: HTMLElement, scrollHeight: number, clientHeight: number, scrollTop: number): void {
	Object.defineProperty(element, 'scrollHeight', { value: scrollHeight, configurable: true });
	Object.defineProperty(element, 'clientHeight', { value: clientHeight, configurable: true });
	element.scrollTop = scrollTop;
}

export function selectText(node: Node, end: number): Selection {
	const selection = window.getSelection();
	if (selection === null) throw new Error('The test page has no selection. Selection tests need a document.');
	const range = document.createRange();
	range.setStart(node, 0);
	range.setEnd(node, end);
	selection.removeAllRanges();
	selection.addRange(range);
	return selection;
}
