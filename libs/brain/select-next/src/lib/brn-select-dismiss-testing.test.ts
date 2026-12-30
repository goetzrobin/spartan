import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnSelectImports } from '../index';
import { find } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="open()" (openChangeDetails)="changed($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="a">a</div>
			</div>
		</div>
		<div data-testid="outside" style="overflow-y: auto">Outside</div>
	`,
})
export class DismissHost {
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

export function shown(): boolean {
	return find('popup')?.hasAttribute('data-open') ?? false;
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
	return new Touch({ identifier: 1, target, clientX, clientY: 0 });
}

export function touch(target: Element, type: string, point: Touch, ended = false): boolean {
	return target.dispatchEvent(
		new TouchEvent(type, { bubbles: true, cancelable: true, touches: ended ? [] : [point], changedTouches: [point] }),
	);
}

export function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect (openChangeDetails)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal="let ctx; container: container()" data-testid="popup">
				<div brnSelectItem value="a">a</div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
export class DismissShadowHost {
	public readonly container = input.required<ShadowRoot>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
}
