import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { cdp } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [defaultOpen]="true" (openChangeDetails)="changed($event)">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Popup</div>
		</div>
		<div data-testid="outside" style="overflow-y: auto">Outside</div>
	`,
})
export class DismissHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
	public readonly cancels = signal(false);

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.cancels()) details.cancel();
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="first()" (openChangeDetails)="changed('first', $event)">
			<div brnPopoverPopup *brnPopoverPortal data-testid="first">First</div>
		</div>
		<div brnPopover [modal]="false" [open]="second()" (openChangeDetails)="changed('second', $event)">
			<div brnPopoverPopup *brnPopoverPortal data-testid="second">Second</div>
		</div>
	`,
})
export class TwoInstancesHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: { id: 'first' | 'second'; details: BrnPopoverChangeDetails }[] = [];

	protected changed(id: 'first' | 'second', details: BrnPopoverChangeDetails): void {
		this.changes.push({ id, details });
		this[id].set(details.open);
	}
}

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

export async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

export function focusedTarget(): Element {
	return document.activeElement ?? document.body;
}

export function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

export function pressEscape(): boolean {
	return focusedTarget().dispatchEvent(escapeOn());
}

export function fire(target: Element, type: string, init: PointerEventInit = {}): boolean {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	return target.dispatchEvent(
		type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options),
	);
}

export function pressMouse(target: Element, init: PointerEventInit = {}, pointerType: 'mouse' | 'pen' = 'mouse'): void {
	fire(target, 'pointerdown', { pointerType, button: 0, ...init });
	fire(target, 'mousedown', init);
}

export function touchAt(target: Element, clientX: number): Touch {
	return new Touch({ identifier: 1, target, clientX, clientY: 0 });
}

export function startTouch(target: Element): Touch {
	const start = touchAt(target, 0);
	target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [start], changedTouches: [start] }));
	return start;
}

export function moveTouch(target: Element, distance: number): Touch {
	const moved = touchAt(target, distance);
	target.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [moved], changedTouches: [moved] }));
	return moved;
}

export function clickMouse(target: Element): void {
	target.dispatchEvent(
		new PointerEvent('pointerdown', {
			bubbles: true,
			composed: true,
			cancelable: true,
			pointerType: 'mouse',
			button: 0,
		}),
	);
	target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true, button: 0 }));
	target.dispatchEvent(
		new PointerEvent('pointerup', { bubbles: true, composed: true, cancelable: true, pointerType: 'mouse' }),
	);
	target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, composed: true, cancelable: true }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, detail: 1 }));
}

export function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}

export function touchEvent(target: Element, type: string, point: Touch, ended = false): boolean {
	return target.dispatchEvent(
		new TouchEvent(type, { bubbles: true, cancelable: true, touches: ended ? [] : [point], changedTouches: [point] }),
	);
}

export function tapWithTouch(target: Element): void {
	const point = touchAt(target, 0);
	fire(target, 'pointerdown', { pointerType: 'touch' });
	touchEvent(target, 'touchstart', point);
	fire(target, 'pointerup', { pointerType: 'touch' });
	touchEvent(target, 'touchend', point, true);
	fire(target, 'mousedown');
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

type TouchType = 'touchStart' | 'touchMove' | 'touchEnd';

export async function realTouch(type: TouchType, element: Element, moved = 0): Promise<void> {
	const frame = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
	const scale = frame.width / window.innerWidth || 1;
	const box = element.getBoundingClientRect();
	const point = { x: frame.left + (box.left + 5 + moved) * scale, y: frame.top + (box.top + 5) * scale };
	await cdp().send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [point] });
}
