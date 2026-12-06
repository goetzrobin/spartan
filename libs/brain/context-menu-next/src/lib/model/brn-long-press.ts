export const BRN_LONG_PRESS_MS = 500;
export const BRN_LONG_PRESS_MOVE_PX = 10;

export interface BrnTouchPoint {
	readonly x: number;
	readonly y: number;
}

export function brnLongPressMoved(
	start: BrnTouchPoint,
	now: BrnTouchPoint,
	threshold = BRN_LONG_PRESS_MOVE_PX,
): boolean {
	return Math.abs(now.x - start.x) > threshold || Math.abs(now.y - start.y) > threshold;
}

export function brnIsContextMenuKey(event: { readonly key: string; readonly shiftKey: boolean }): boolean {
	return event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
}

export function brnInsideBox(
	point: BrnTouchPoint,
	box: { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number },
): boolean {
	return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}
