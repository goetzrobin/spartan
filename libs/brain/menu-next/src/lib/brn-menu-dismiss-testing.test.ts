import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import type { BrnPopoverChangeDetails, BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { BrnMenuImports } from '../index';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" (openChangeDetails)="changed($event)">
			<button brnMenuTrigger data-testid="trigger">Open menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div data-testid="outside" style="overflow-y: auto">Outside</div>
	`,
})
export class MenuDismissHost {
	public readonly open = signal(true);
	public readonly cancels = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.cancels()) {
			details.cancel();
			return;
		}
		this.open.set(details.open);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="first()" (openChangeDetails)="changed('first', $event)">
			<button brnMenuTrigger>Open menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="first">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div brnMenu [open]="second()" (openChangeDetails)="changed('second', $event)">
			<button brnMenuTrigger>Open menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="second">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
export class MenuTwoInstancesHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: { id: 'first' | 'second'; details: BrnPopoverChangeDetails }[] = [];

	protected changed(id: 'first' | 'second', details: BrnPopoverChangeDetails): void {
		this.changes.push({ id, details });
		this[id].set(details.open);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChangeDetails)="changes.push($event)">
			<button brnMenuTrigger data-testid="trigger">Open menu</button>
			<div brnMenuPopup *brnMenuPortal="let ctx; container: container()" data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
export class MenuShadowHost {
	public readonly container = input.required<BrnPopoverContainer>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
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

export function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

export function focusedTarget(): Element {
	return document.activeElement ?? document.body;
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

export function clickMouse(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'mouse', button: 0 });
	fire(target, 'mousedown', { button: 0 });
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

export function touchAt(target: Element, clientX: number): Touch {
	return brnTouch({ identifier: 1, target, clientX, clientY: 0 });
}

export function touch(target: Element, type: string, point: Touch, ended = false): boolean {
	return target.dispatchEvent(
		brnTouchEvent(type, { bubbles: true, cancelable: true, touches: ended ? [] : [point], changedTouches: [point] }),
	);
}

export function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}
