import type { ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const UNTIL_TIMEOUT_MS = 3000;
const UNTIL_INTERVAL_MS = 10;

export async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	const deadline = Date.now() + UNTIL_TIMEOUT_MS;
	for (;;) {
		fixture.detectChanges();
		await fixture.whenStable();
		try {
			check();
			return;
		} catch (error) {
			if (Date.now() >= deadline) throw error;
		}
		await wait(UNTIL_INTERVAL_MS);
	}
}

export async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}

export function holdClock(): void {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

export function releaseClock(): void {
	vi.useRealTimers();
}

export async function pass(fixture: ComponentFixture<unknown>, ms: number): Promise<void> {
	vi.advanceTimersByTime(ms);
	await settle(fixture);
}

export async function untilPassed(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	for (let passed = 0; ; passed += UNTIL_INTERVAL_MS) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
		try {
			check();
			return;
		} catch (error) {
			if (passed >= UNTIL_TIMEOUT_MS) throw error;
		}
		vi.advanceTimersByTime(UNTIL_INTERVAL_MS);
	}
}

export function finishAnimations(element: Element): void {
	const animations = element.getAnimations();
	expect(animations.length).toBeGreaterThan(0);
	for (const animation of animations) animation.finish();
	for (const animation of animations) expect(animation.playState).toBe('finished');
}

export function centre(element: Element): { x: number; y: number } {
	const box = element.getBoundingClientRect();
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

export function pointer(
	type: string,
	target: Element,
	at = centre(target),
	relatedTarget: Element | null = null,
	pointerType: 'mouse' | 'touch' | 'pen' = 'mouse',
): void {
	target.dispatchEvent(
		new PointerEvent(type, {
			pointerType,
			clientX: at.x,
			clientY: at.y,
			relatedTarget,
			movementX: type === 'pointermove' ? 1 : 0,
			movementY: type === 'pointermove' ? 1 : 0,
			bubbles: type === 'pointermove' || type === 'pointerdown',
		}),
	);
}

export function hover(target: Element, from: Element | null = null): void {
	if (from !== null) pointer('pointerleave', from, centre(target), target);
	pointer('pointerenter', target, centre(target), from);
	pointer('pointermove', target);
}

export function focused(): string | null {
	return document.activeElement?.getAttribute('data-testid') ?? null;
}
