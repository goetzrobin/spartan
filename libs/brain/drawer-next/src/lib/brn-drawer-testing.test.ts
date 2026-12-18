import type { ComponentFixture } from '@angular/core/testing';

export interface TimedSwipeStep {
	readonly type: 'down' | 'move' | 'up' | 'cancel';
	readonly x: number;
	readonly y: number;
	readonly time: number;
}

const POINTER_EVENT: Record<TimedSwipeStep['type'], string> = {
	down: 'pointerdown',
	move: 'pointermove',
	up: 'pointerup',
	cancel: 'pointercancel',
};

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function need(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`No element with data-testid="${id}" is rendered.`);
	return element;
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});
	fixture.detectChanges();
	await fixture.whenStable();
}

export function firePointer(element: HTMLElement, step: TimedSwipeStep, pointerType = 'mouse'): PointerEvent {
	const pressed = step.type === 'down' || step.type === 'move';
	const event = new PointerEvent(POINTER_EVENT[step.type], {
		bubbles: true,
		cancelable: true,
		composed: true,
		pointerId: 1,
		pointerType,
		button: step.type === 'move' ? -1 : 0,
		buttons: pressed ? 1 : 0,
		clientX: step.x,
		clientY: step.y,
	});
	Object.defineProperty(event, 'timeStamp', { value: step.time });
	element.dispatchEvent(event);
	return event;
}

export async function simulateTimedSwipe(
	fixture: ComponentFixture<unknown>,
	element: HTMLElement,
	steps: readonly TimedSwipeStep[],
): Promise<void> {
	for (const step of steps) {
		firePointer(element, step);
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

export async function simulateTimedDownSwipe(
	fixture: ComponentFixture<unknown>,
	element: HTMLElement,
	startY: number,
	endY: number,
	startTime: number,
	moveTime: number,
	endTime: number,
	settleTime: number | null = null,
): Promise<void> {
	await simulateTimedSwipe(fixture, element, [
		{ type: 'down', x: 100, y: startY, time: startTime },
		{ type: 'move', x: 100, y: startY + 1, time: moveTime },
		...(settleTime === null ? [] : [{ type: 'move', x: 100, y: endY - 1, time: settleTime } as const]),
		{ type: 'move', x: 100, y: endY, time: endTime - 1 },
		{ type: 'up', x: 100, y: endY, time: endTime },
	]);
}

export async function simulateTimedRightSwipe(
	fixture: ComponentFixture<unknown>,
	element: HTMLElement,
	startX: number,
	endX: number,
	startTime: number,
	moveTime: number,
	endTime: number,
): Promise<void> {
	await simulateTimedSwipe(fixture, element, [
		{ type: 'down', x: startX, y: 100, time: startTime },
		{ type: 'move', x: startX + 1, y: 100, time: moveTime },
		{ type: 'move', x: endX, y: 100, time: endTime - 1 },
		{ type: 'up', x: endX, y: 100, time: endTime },
	]);
}

export function allowMotion(): () => void {
	const guards = Array.from(document.head.querySelectorAll('style')).filter((style) =>
		(style.textContent ?? '').includes('transition: none !important'),
	);
	for (const guard of guards) guard.disabled = true;
	return () => {
		for (const guard of guards) guard.disabled = false;
	};
}

export function addStyles(css: string): () => void {
	const style = document.createElement('style');
	style.textContent = css;
	document.head.appendChild(style);
	return () => {
		style.remove();
	};
}
