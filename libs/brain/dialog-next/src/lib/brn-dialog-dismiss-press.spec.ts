import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { BrnDialogImports } from '../index';
import { DismissHost, clickMouse, fire, outsideTarget, reasons, until } from './brn-dialog-dismiss-testing.test';
import { backdrops, brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="opener" (pointerdown)="open.set(true)">Opener</button>
		<div brnDialog [open]="open()" (openChangeDetails)="changed($event)">
			<div brnDialogPopup *brnDialogPortal data-testid="popup"><button>Inside</button></div>
		</div>
	`,
})
class OpenOnPressHost {
	public readonly open = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

function touchOn(target: Element, clientX: number): Touch {
	return brnTouch({ identifier: 1, target, clientX, clientY: 0 });
}

function touch(target: Element, type: string, point: Touch, ended = false): void {
	target.dispatchEvent(
		brnTouchEvent(type, { bubbles: true, cancelable: true, touches: ended ? [] : [point], changedTouches: [point] }),
	);
}

function touchClick(target: Element): void {
	target.dispatchEvent(new PointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'touch', detail: 1 }));
}

function tapOutside(): void {
	const outside = outsideTarget();
	fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
	const point = touchOn(outside, 0);
	touch(outside, 'touchstart', point);
	fire(outside, 'pointerup', { pointerType: 'touch' });
	touch(outside, 'touchend', point, true);
	fire(outside, 'mousedown');
	fire(outside, 'mouseup');
	touchClick(outside);
}

describe.each(brnDialogChangeDetectionModes)(
	'BrnDialog popup dismiss conformance, presses (%s)',
	(_mode, providers) => {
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

		it.each(['mouse', 'pen'] as const)(
			'closes on the click of an outside %s press, not on the press [dlg-259]',
			(pointerType) => {
				const outside = outsideTarget();

				fire(outside, 'pointerdown', { pointerType, button: 0 });
				fire(outside, 'mousedown');
				expect(host.changes).toEqual([]);
				fire(outside, 'mouseup');
				const click = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
				outside.dispatchEvent(click);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
				expect(host.changes[0]?.event).toBe(click);
			},
		);

		it('stays open when a press starts inside and is released outside [dlg-260]', () => {
			const outside = outsideTarget();

			fire(get('popup'), 'pointerdown', { pointerType: 'mouse', button: 0 });
			fire(get('popup'), 'mousedown');
			fire(outside, 'pointerup', { pointerType: 'mouse' });
			fire(outside, 'mouseup');
			fire(document.body, 'click', { detail: 1 });
			expect(host.changes).toEqual([]);

			clickMouse(outside);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('closes on an outside click after a right-click inside the popup [dlg-263]', async () => {
			const popup = get('popup');

			fire(popup, 'pointerdown', { pointerType: 'mouse', button: 2 });
			fire(popup, 'mousedown', { button: 2 });
			fire(popup, 'contextmenu', { button: 2 });
			await settle(fixture);
			expect(host.changes).toEqual([]);

			clickMouse(outsideTarget());
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it.each([
			{ name: 'a keyboard', pointerType: null, pressInsideFirst: false },
			{ name: 'an assistive technology', pointerType: 'mouse', pressInsideFirst: false },
			{ name: 'a scripted', pointerType: null, pressInsideFirst: true },
		] as const)('closes on $name outside click without a press [dlg-265]', ({ pointerType, pressInsideFirst }) => {
			if (pressInsideFirst) clickMouse(get('popup'));
			const click = new MouseEvent('click', { bubbles: true, detail: 0 });
			if (pointerType !== null) Object.defineProperty(click, 'pointerType', { value: pointerType });

			outsideTarget().dispatchEvent(click);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('closes on an outside click whose press had only a pointerdown [dlg-266]', () => {
			const outside = outsideTarget();

			fire(outside, 'pointerdown', { pointerType: 'mouse', button: 0 });
			fire(outside, 'click', { detail: 1 });

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('closes on the next outside click when no click follows the release [dlg-268]', async () => {
			const popup = get('popup');
			popup.addEventListener('pointerdown', (event) => {
				event.preventDefault();
			});
			fire(popup, 'pointerdown', { pointerType: 'mouse', button: 0 });
			fire(popup, 'mousedown');
			const outside = outsideTarget();
			fire(outside, 'pointerup', { pointerType: 'mouse' });
			fire(outside, 'mouseup');
			await new Promise((resolve) => setTimeout(resolve, 0));

			fire(outside, 'click');

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('closes on the click after an outside tap, not on its touch or compatibility mouse events [dlg-270]', async () => {
			const outside = outsideTarget();
			fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
			const point = touchOn(outside, 0);
			touch(outside, 'touchstart', point);
			fire(outside, 'pointerup', { pointerType: 'touch' });
			touch(outside, 'touchend', point, true);
			fire(outside, 'mousedown');
			fire(outside, 'mouseup');
			await settle(fixture);
			expect(host.changes).toEqual([]);
			expect(find('popup')).not.toBeNull();

			touchClick(outside);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it.each([
			{ name: 'scrolls', distance: 12 },
			{ name: 'is canceled', distance: 0 },
		])('stays open when an outside touch $name, then dismisses on a fresh tap [dlg-271]', async ({ distance }) => {
			const outside = outsideTarget();
			fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
			touch(outside, 'touchstart', touchOn(outside, 0));
			const point = touchOn(outside, distance);
			touch(outside, 'touchmove', point);
			fire(outside, 'pointercancel', { pointerType: 'touch' });
			touch(outside, 'touchcancel', point, true);
			await settle(fixture);
			expect(host.changes).toEqual([]);
			expect(find('popup')).not.toBeNull();

			tapOutside();

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});
	},
);

describe.each(brnDialogChangeDetectionModes)('BrnDialog popup dismiss conformance, opener (%s)', (_mode, providers) => {
	it('stays open on the rest of the press that opened it [dlg-264]', async () => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(OpenOnPressHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		const opener = get('opener');
		fire(opener, 'pointerdown', { pointerType: 'mouse', button: 0 });
		await until(fixture, () => find('popup') !== null && backdrops().length > 0);

		fire(opener, 'mousedown');
		fire(opener, 'mouseup');
		fire(opener, 'click', { detail: 1 });
		expect(host.changes).toEqual([]);

		clickMouse(outsideTarget());
		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		fixture.destroy();
	});
});
