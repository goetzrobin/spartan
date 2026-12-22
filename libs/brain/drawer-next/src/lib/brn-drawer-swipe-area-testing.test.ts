import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { BrnDrawerImports, type BrnDrawerSwipeDirection } from '../index';
import { need, settle } from './brn-drawer-testing.test';

export interface Point {
	readonly x: number;
	readonly y: number;
}

export interface SwipeOptions {
	readonly input?: 'pointer' | 'touch';
	readonly pointerType?: 'mouse' | 'pen';
	readonly timeStepMs?: number;
	readonly beforeRelease?: () => Promise<void> | void;
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div brnDrawer [modal]="modal()" [initialFocus]="false" (openChange)="changes.push($event)">
			<div
				brnDrawerSwipeArea
				data-testid="swipe-area"
				[disabled]="disabled()"
				[swipeDirection]="direction()"
				style="position: fixed; bottom: 0; left: 0; width: 100%; height: 40px"
			></div>
			@if (withSibling()) {
				<div
					brnDrawerSwipeArea
					data-testid="sibling-area"
					style="position: fixed; top: 0; left: 0; width: 100%; height: 40px"
				></div>
			}
			@if (withPopup()) {
				<div brnDrawerViewport *brnDrawerPortal>
					<div
						brnDrawerPopup
						data-testid="popup"
						style="position: fixed; bottom: 0; left: 0; width: 100%; height: 200px"
					>
						Drawer
					</div>
				</div>
			}
		</div>
	`,
})
export class SwipeAreaHost {
	public readonly disabled = signal(false);
	public readonly direction = signal<BrnDrawerSwipeDirection | undefined>(undefined);
	public readonly withPopup = signal(false);
	public readonly withSibling = signal(false);
	public readonly modal = signal(true);
	public readonly changes: boolean[] = [];
}

export function stamped<T extends Event>(event: T, time: number): T {
	Object.defineProperty(event, 'timeStamp', { value: time });
	return event;
}

export function pointer(
	element: HTMLElement,
	type: string,
	point: Point,
	time: number,
	init: { readonly buttons: number; readonly pointerType?: string },
): boolean {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		pointerId: 1,
		pointerType: init.pointerType ?? 'mouse',
		button: type === 'pointermove' ? -1 : 0,
		buttons: init.buttons,
		clientX: point.x,
		clientY: point.y,
	});
	return element.dispatchEvent(stamped(event, time));
}

export function touch(element: HTMLElement, type: string, point: Point, time: number): void {
	const item = brnTouch({ identifier: 1, target: element, clientX: point.x, clientY: point.y });
	const ended = type === 'touchend' || type === 'touchcancel';
	element.dispatchEvent(
		brnTouchEvent(type, {
			bubbles: true,
			cancelable: true,
			touches: ended ? [] : [item],
			changedTouches: [item],
			timeStamp: time,
		}),
	);
}

export async function step(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

export async function swipe(
	fixture: ComponentFixture<unknown>,
	element: HTMLElement,
	start: Point,
	end: Point,
	options: SwipeOptions = {},
): Promise<void> {
	const near = {
		x: start.x + (end.x === start.x ? 0 : Math.sign(end.x - start.x)),
		y: start.y + (end.y === start.y ? 0 : Math.sign(end.y - start.y)),
	};
	const timeStep = options.timeStepMs ?? 16;
	if (options.input === 'touch') {
		for (const [type, point, time] of [
			['touchstart', start, 1],
			['touchmove', near, 1 + timeStep],
			['touchmove', end, 1 + 2 * timeStep],
		] as const) {
			touch(element, type, point, time);
			await step(fixture);
		}
		await options.beforeRelease?.();
		touch(element, 'touchend', end, 1 + 3 * timeStep);
		await step(fixture);
		return;
	}
	const pointerType = options.pointerType ?? 'mouse';
	pointer(element, 'pointerdown', start, 1, { buttons: 1, pointerType });
	await step(fixture);
	pointer(element, 'pointermove', near, 1 + timeStep, { buttons: 1, pointerType });
	await step(fixture);
	pointer(element, 'pointermove', end, 1 + 2 * timeStep, { buttons: 1, pointerType });
	await step(fixture);
	await options.beforeRelease?.();
	pointer(element, 'pointerup', end, 1 + 3 * timeStep, { buttons: 0, pointerType });
	await step(fixture);
}

export function swipeUp(fixture: ComponentFixture<unknown>, startY: number, endY: number, options?: SwipeOptions) {
	return swipe(fixture, need('swipe-area'), { x: 10, y: startY }, { x: 10, y: endY }, options);
}

export function pressOutside(target: Element = document.body): void {
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, pointerType: 'mouse' }));
	target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, buttons: 0, pointerType: 'mouse' }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

export function pressOutsideTouch(target: Element = document.body): void {
	const item = brnTouch({ identifier: 1, target, clientX: 0, clientY: 0 });
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, pointerType: 'touch' }));
	target.dispatchEvent(brnTouchEvent('touchstart', { bubbles: true, touches: [item], changedTouches: [item] }));
	target.dispatchEvent(brnTouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [item] }));
	target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, pointerType: 'touch' }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

export async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

export async function nextMacrotask(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await settle(fixture);
}
