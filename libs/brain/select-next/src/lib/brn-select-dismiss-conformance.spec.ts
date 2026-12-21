import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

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
class DismissHost {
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

function shown(): boolean {
	return find('popup')?.hasAttribute('data-open') ?? false;
}

function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

function focusedTarget(): Element {
	return document.activeElement ?? document.body;
}

function pressEscape(): boolean {
	return focusedTarget().dispatchEvent(escapeOn());
}

function fire(target: Element, type: string, init: PointerEventInit = {}): boolean {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	return target.dispatchEvent(
		type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options),
	);
}

function clickMouse(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'mouse', button: 0 });
	fire(target, 'mousedown', { button: 0 });
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

function touchAt(target: Element, clientX: number): Touch {
	return new Touch({ identifier: 1, target, clientX, clientY: 0 });
}

function touch(target: Element, type: string, point: Touch, ended = false): boolean {
	return target.dispatchEvent(
		new TouchEvent(type, { bubbles: true, cancelable: true, touches: ended ? [] : [point], changedTouches: [point] }),
	);
}

function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}

describe('SelectRoot.test.tsx › popupDismissConformanceTests on the rewrite', () => {
	let fixture: ComponentFixture<DismissHost>;
	let host: DismissHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DismissHost);
		host = fixture.componentInstance;
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	describe('Escape key', () => {
		it('prevents the default action of the Escape key that closes it [sel-584]', async () => {
			const notCanceled = pressEscape();

			expect(notCanceled).toBe(false);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			await until(fixture, () => {
				expect(shown()).toBe(false);
			});
		});

		it('passes the Escape keydown to onOpenChange [sel-585]', () => {
			const event = escapeOn();

			focusedTarget().dispatchEvent(event);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			expect(host.changes[0]?.event).toBe(event);
		});

		it('keeps the default action of an Escape key whose close is canceled [sel-586]', async () => {
			host.cancels.set(true);

			const notCanceled = pressEscape();
			await settle(fixture);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			expect(notCanceled).toBe(true);
			expect(shown()).toBe(true);
		});
	});

	describe('IME composition', () => {
		it('dismisses on an Escape after the composition ends [sel-587]', async () => {
			const target = focusedTarget();

			target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			target.dispatchEvent(escapeOn({ isComposing: true }));
			target.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
			await new Promise((resolve) => setTimeout(resolve, 10));
			expect(host.changes).toEqual([]);

			pressEscape();

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
		});
	});

	describe('outside press', () => {
		it('closes on an outside click [sel-589]', () => {
			clickMouse(get('outside'));

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('stays open on a click inside the popup [sel-590]', async () => {
			clickMouse(get('popup'));
			await settle(fixture);

			expect(host.changes).toEqual([]);
			expect(shown()).toBe(true);
		});

		it('closes on an outside press that a listener on its target stops [sel-591]', () => {
			const outside = get('outside');
			const stop = (event: Event) => {
				event.stopPropagation();
			};
			for (const type of ['pointerdown', 'mousedown', 'click']) outside.addEventListener(type, stop);

			clickMouse(outside);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('does not cancel the default action of an outside touchmove [sel-595]', () => {
			const outside = get('outside');
			touch(outside, 'touchstart', touchAt(outside, 0));

			const notCanceled = touch(outside, 'touchmove', touchAt(outside, 12));

			expect(notCanceled).toBe(true);
		});

		it('stays open when a touch that starts inside the popup moves away [sel-603]', () => {
			const popup = get('popup');

			touch(popup, 'touchstart', touchAt(popup, 0));
			touch(popup, 'touchmove', touchAt(popup, 12));

			expect(host.changes).toEqual([]);
		});
	});
});
