import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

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
class DismissHost {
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
class TwoInstancesHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: { id: 'first' | 'second'; details: BrnPopoverChangeDetails }[] = [];

	protected changed(id: 'first' | 'second', details: BrnPopoverChangeDetails): void {
		this.changes.push({ id, details });
		this[id].set(details.open);
	}
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function focusedTarget(): Element {
	return document.activeElement ?? document.body;
}

function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

function pressEscape(): boolean {
	return focusedTarget().dispatchEvent(escapeOn());
}

function clickMouse(target: Element): void {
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

function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}

describe.each(brnChangeDetectionModes)('BrnPopover popup dismiss conformance (%s)', (_mode, providers) => {
	describe('one instance', () => {
		let fixture: ComponentFixture<DismissHost>;
		let host: DismissHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(DismissHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
		});

		afterEach(() => {
			fixture.destroy();
		});

		describe('Escape key', () => {
			it('prevents the default action of the Escape key that closes it [dismiss-conformance-1]', async () => {
				const notCanceled = pressEscape();

				expect(notCanceled).toBe(false);
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				await until(fixture, () => find('popup') === null);
			});

			it('passes the Escape keydown to onOpenChange [dismiss-conformance-2]', () => {
				const event = escapeOn();

				focusedTarget().dispatchEvent(event);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(host.changes[0]?.event).toBe(event);
			});

			it('keeps the default action of an Escape key whose close is canceled [dismiss-conformance-3]', async () => {
				host.cancels.set(true);

				const notCanceled = pressEscape();
				await settle(fixture);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(notCanceled).toBe(true);
				expect(find('popup')).not.toBeNull();
			});
		});

		describe('IME composition', () => {
			it('dismisses on an Escape after the composition ends [dismiss-conformance-5]', async () => {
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
			it('closes on an outside click [dismiss-conformance-7]', async () => {
				await userEvent.click(get('outside'));

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('stays open on a click inside the popup [dismiss-conformance-8]', async () => {
				clickMouse(get('popup'));
				await settle(fixture);

				expect(host.changes).toEqual([]);
				expect(find('popup')).not.toBeNull();
			});

			it('closes on an outside press that a listener on its target stops [dismiss-conformance-9]', () => {
				const outside = get('outside');
				const stop = (event: Event) => {
					event.stopPropagation();
				};
				for (const type of ['pointerdown', 'mousedown', 'click']) outside.addEventListener(type, stop);

				clickMouse(outside);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('does not cancel the default action of an outside touchmove [dismiss-conformance-14]', () => {
				const outside = get('outside');
				const start = new Touch({ identifier: 1, target: outside, clientX: 0, clientY: 0 });
				outside.dispatchEvent(
					new TouchEvent('touchstart', { bubbles: true, touches: [start], changedTouches: [start] }),
				);
				const moved = new Touch({ identifier: 1, target: outside, clientX: 12, clientY: 0 });

				const notCanceled = outside.dispatchEvent(
					new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [moved], changedTouches: [moved] }),
				);

				expect(notCanceled).toBe(true);
			});
		});
	});

	describe.each([
		{ order: 'declaration order', earlier: 'first', later: 'second' },
		{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
	] as const)('BrnPopover dismiss conformance with two instances opened in $order', ({ earlier, later }) => {
		let twoFixture: ComponentFixture<TwoInstancesHost>;
		let two: TwoInstancesHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			twoFixture = TestBed.createComponent(TwoInstancesHost);
			two = twoFixture.componentInstance;
			two[earlier].set(true);
			await until(twoFixture, () => find(earlier) !== null);
			two[later].set(true);
			await until(twoFixture, () => find(later) !== null);
		});

		afterEach(() => {
			twoFixture.destroy();
		});

		it('closes only the later of the two on Escape, and the earlier on the next [dismiss-conformance-4]', async () => {
			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
			]);
			await settle(twoFixture);

			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
				[earlier, false, 'escape-key'],
			]);
		});

		it.each([
			{ name: 'keeps both open', pressed: 'later', closesLater: false },
			{ name: 'closes the later', pressed: 'earlier', closesLater: true },
		] as const)(
			'$name on a press inside the $pressed of the two [dismiss-conformance-16]',
			async ({ pressed, closesLater }) => {
				clickMouse(get(pressed === 'later' ? later : earlier));
				await settle(twoFixture);

				expect(two.changes.filter(({ id }) => id === earlier)).toEqual([]);
				expect(two.changes.filter(({ id }) => id === later)).toHaveLength(closesLater ? 1 : 0);
			},
		);
	});
});
