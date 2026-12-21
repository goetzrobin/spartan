export interface BrnTouchEventInit {
	readonly bubbles?: boolean;
	readonly cancelable?: boolean;
	readonly composed?: boolean;
	readonly touches?: readonly Touch[];
	readonly changedTouches?: readonly Touch[];
	readonly targetTouches?: readonly Touch[];
	readonly timeStamp?: number;
}

export function brnTouch(init: TouchInit): Touch {
	const clientX = init.clientX ?? 0;
	const clientY = init.clientY ?? 0;
	return {
		identifier: init.identifier,
		target: init.target,
		clientX,
		clientY,
		pageX: init.pageX ?? clientX + window.scrollX,
		pageY: init.pageY ?? clientY + window.scrollY,
		screenX: init.screenX ?? clientX,
		screenY: init.screenY ?? clientY,
		radiusX: init.radiusX ?? 0,
		radiusY: init.radiusY ?? 0,
		rotationAngle: init.rotationAngle ?? 0,
		force: init.force ?? 0,
	};
}

function touchList(touches: readonly Touch[]): TouchList {
	const items = [...touches];
	return Object.assign(items, { item: (index: number): Touch | null => items[index] ?? null });
}

export function brnTouchEvent(type: string, init: BrnTouchEventInit = {}): TouchEvent {
	const event = new TouchEvent(type, {
		bubbles: init.bubbles ?? false,
		cancelable: init.cancelable ?? false,
		composed: init.composed ?? false,
	});
	Object.defineProperties(event, {
		touches: { value: touchList(init.touches ?? []) },
		changedTouches: { value: touchList(init.changedTouches ?? []) },
		targetTouches: { value: touchList(init.targetTouches ?? []) },
	});
	if (init.timeStamp !== undefined) Object.defineProperty(event, 'timeStamp', { value: init.timeStamp });
	return event;
}
