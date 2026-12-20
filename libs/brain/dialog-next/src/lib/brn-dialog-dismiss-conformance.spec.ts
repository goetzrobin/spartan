import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { BrnDialogImports } from '../index';
import {
	DismissHost,
	clickMouse,
	escapeOn,
	focusedTarget,
	outsideTarget,
	pressEscape,
	reasons,
	until,
} from './brn-dialog-dismiss-testing.test';
import { backdrops, brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="first()" (openChangeDetails)="changed('first', $event)">
			<div brnDialogPopup *brnDialogPortal data-testid="first"><button>First</button></div>
		</div>
		<div brnDialog [open]="second()" (openChangeDetails)="changed('second', $event)">
			<div brnDialogPopup *brnDialogPortal data-testid="second"><button>Second</button></div>
		</div>
	`,
})
class TwoDialogsHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: { id: 'first' | 'second'; details: BrnPopoverChangeDetails }[] = [];

	protected changed(id: 'first' | 'second', details: BrnPopoverChangeDetails): void {
		this.changes.push({ id, details });
		this[id].set(details.open);
	}
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog popup dismiss conformance (%s)', (_mode, providers) => {
	describe('one instance', () => {
		let fixture: ComponentFixture<DismissHost>;
		let host: DismissHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(DismissHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null && backdrops().length > 0);
		});

		afterEach(() => {
			fixture.destroy();
		});

		describe('Escape key', () => {
			it('prevents the default action of the Escape key that closes it [dlg-242]', async () => {
				const notCanceled = pressEscape();

				expect(notCanceled).toBe(false);
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				await until(fixture, () => find('popup') === null);
			});

			it('passes the Escape keydown to onOpenChange [dlg-243]', () => {
				const event = escapeOn();

				focusedTarget().dispatchEvent(event);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(host.changes[0]?.event).toBe(event);
			});

			it('keeps the default action of an Escape key whose close is canceled [dlg-244]', async () => {
				host.cancels.set(true);

				const notCanceled = pressEscape();
				await settle(fixture);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(notCanceled).toBe(true);
				expect(find('popup')).not.toBeNull();
			});
		});

		describe('IME composition', () => {
			it('dismisses on an Escape after the composition ends [dlg-246]', async () => {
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
			it('closes on an outside click [dlg-248]', () => {
				clickMouse(outsideTarget());

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('stays open on a click inside the popup [dlg-249]', async () => {
				clickMouse(get('popup'));
				await settle(fixture);

				expect(host.changes).toEqual([]);
				expect(find('popup')).not.toBeNull();
			});

			it('closes on an outside press that a listener on its target stops [dlg-250]', () => {
				const outside = outsideTarget();
				const stop = (event: Event) => {
					event.stopPropagation();
				};
				for (const type of ['pointerdown', 'mousedown', 'click']) outside.addEventListener(type, stop);

				clickMouse(outside);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('does not cancel the default action of an outside touchmove [dlg-255]', () => {
				const outside = outsideTarget();
				const start = brnTouch({ identifier: 1, target: outside, clientX: 0, clientY: 0 });
				outside.dispatchEvent(
					brnTouchEvent('touchstart', { bubbles: true, touches: [start], changedTouches: [start] }),
				);
				const moved = brnTouch({ identifier: 1, target: outside, clientX: 12, clientY: 0 });

				const notCanceled = outside.dispatchEvent(
					brnTouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [moved], changedTouches: [moved] }),
				);

				expect(notCanceled).toBe(true);
			});
		});
	});

	describe.each([
		{ order: 'declaration order', earlier: 'first', later: 'second' },
		{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
	] as const)('two instances opened in $order', ({ order, earlier, later }) => {
		let fixture: ComponentFixture<TwoDialogsHost>;
		let two: TwoDialogsHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(TwoDialogsHost);
			two = fixture.componentInstance;
			two[earlier].set(true);
			await until(fixture, () => find(earlier) !== null);
			two[later].set(true);
			await until(fixture, () => find(later) !== null);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it(`closes only the later of two instances opened in ${order} on Escape, and the earlier on the next [dlg-245]`, async () => {
			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
			]);
			await settle(fixture);

			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
				[earlier, false, 'escape-key'],
			]);
		});
	});
});
