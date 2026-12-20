import { ErrorHandler } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnScrollArea } from './brn-scroll-area';
import type { BrnScrollAreaMachine } from './brn-scroll-area-token';

export const VIEWPORT_SIZE = 200;
export const SCROLLABLE_CONTENT_SIZE = 1000;
export const SCROLL_TIMEOUT = 500;

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

export async function waitFor(fixture: ComponentFixture<unknown>, check: () => void, timeout = 1000): Promise<void> {
	const started = performance.now();
	for (;;) {
		fixture.detectChanges();
		try {
			check();
			return;
		} catch (error) {
			if (performance.now() - started > timeout) throw error;
			await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
		}
	}
}

export function byTestId(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export function queryTestId(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function flags(element: Element, names: readonly string[]): Record<string, boolean> {
	return Object.fromEntries(names.map((name) => [name, element.hasAttribute(name)]));
}

export function scroll(element: HTMLElement, target: { scrollTop?: number; scrollLeft?: number } = {}): void {
	if (target.scrollTop !== undefined) element.scrollTop = target.scrollTop;
	if (target.scrollLeft !== undefined) element.scrollLeft = target.scrollLeft;
	element.dispatchEvent(new Event('scroll'));
}

export interface PointerInit {
	readonly button?: number;
	readonly buttons?: number;
	readonly clientX?: number;
	readonly clientY?: number;
	readonly pointerId?: number;
	readonly pointerType?: string;
}

export function pointer(type: string, target: Element, init: PointerInit = {}): PointerEvent {
	const event = new PointerEvent(type, {
		bubbles: type !== 'pointerenter' && type !== 'pointerleave',
		cancelable: true,
		button: init.button ?? 0,
		buttons: init.buttons ?? 0,
		clientX: init.clientX ?? 0,
		clientY: init.clientY ?? 0,
		pointerId: init.pointerId ?? 1,
		pointerType: init.pointerType ?? 'mouse',
	});
	target.dispatchEvent(event);
	return event;
}

export function wheel(target: Element, init: WheelEventInit): boolean {
	return target.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init }));
}

export function define(target: object, properties: Record<string, unknown>): void {
	for (const [key, value] of Object.entries(properties)) {
		Object.defineProperty(target, key, { configurable: true, writable: true, value });
	}
}

export function errorsDuring(run: () => void): unknown[] {
	const errors: unknown[] = [];
	const reported = (event: ErrorEvent) => {
		errors.push(event.error);
		event.preventDefault();
	};
	window.addEventListener('error', reported);
	const handler = vi.spyOn(TestBed.inject(ErrorHandler), 'handleError').mockImplementation((error: unknown) => {
		errors.push(error);
	});
	try {
		run();
	} catch (error) {
		errors.push(error);
	} finally {
		window.removeEventListener('error', reported);
		handler.mockRestore();
	}
	return errors;
}

export function machineOf(fixture: ComponentFixture<unknown>): BrnScrollAreaMachine {
	return fixture.debugElement.query(By.directive(BrnScrollArea)).injector.get(BrnScrollArea).machine();
}
