import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnDialogImports } from '../index';
import { backdrops, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [defaultOpen]="true" (openChangeDetails)="changed($event)">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup">
				<button data-testid="inside">Inside</button>
			</div>
		</div>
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

export function outsideTarget(): HTMLElement {
	const [backdrop] = backdrops();
	if (backdrop === undefined) throw new Error('the modal dialog has no backdrop');
	return backdrop;
}

export function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}
