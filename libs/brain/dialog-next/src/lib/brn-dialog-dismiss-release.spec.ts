import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DismissHost, clickMouse, fire, outsideTarget, reasons, until } from './brn-dialog-dismiss-testing.test';
import { backdrops, brnDialogChangeDetectionModes, find, get } from './brn-dialog-testing';

function pressMouse(target: Element, init: PointerEventInit = {}): void {
	fire(target, 'pointerdown', { pointerType: 'mouse', button: 0, ...init });
	fire(target, 'mousedown', init);
}

describe.each(brnDialogChangeDetectionModes)(
	'BrnDialog popup dismiss conformance, releases (%s)',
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

		it.each([
			{ name: 'no press', press: (_target: Element) => undefined },
			{ name: 'a secondary-button press', press: (target: Element) => pressMouse(target, { button: 2 }) },
			{
				name: 'a canceled press',
				press: (target: Element) => {
					pressMouse(target);
					fire(target, 'pointercancel', { pointerType: 'mouse' });
				},
			},
		])('stays open on an outside click after $name while open [dlg-269]', ({ press }) => {
			const outside = outsideTarget();

			press(outside);
			fire(outside, 'click', { detail: 1 });
			expect(host.changes).toEqual([]);

			clickMouse(outside);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});
		it('stays open when a press starts outside and is released inside [dlg-261]', () => {
			const outside = outsideTarget();

			pressMouse(outside);
			fire(get('popup'), 'pointerup', { pointerType: 'mouse' });
			fire(get('popup'), 'mouseup');
			fire(document.body, 'click', { detail: 1 });
			expect(host.changes).toEqual([]);

			clickMouse(outside);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('ignores only the first outside click after a press is dragged out [dlg-262]', () => {
			const outside = outsideTarget();

			pressMouse(get('popup'));
			fire(outside, 'mouseup');
			fire(get('popup'), 'click');
			fire(outside, 'click');
			expect(host.changes).toEqual([]);

			fire(outside, 'click');
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		describe('after a press inside whose default is prevented', () => {
			beforeEach(() => {
				get('popup').addEventListener('pointerdown', (event) => {
					event.preventDefault();
				});
				pressMouse(get('popup'));
			});

			it.each([
				{
					name: 'released',
					end: (target: Element) => {
						fire(target, 'pointerup', { pointerType: 'mouse' });
						fire(target, 'mouseup');
					},
				},
				{ name: 'canceled', end: (target: Element) => fire(target, 'pointercancel', { pointerType: 'mouse' }) },
			])('ignores only an outside click right after the press is $name outside [dlg-267]', async ({ end }) => {
				const outside = outsideTarget();
				end(outside);

				fire(outside, 'click');
				expect(host.changes).toEqual([]);

				await new Promise((resolve) => setTimeout(resolve, 0));
				fire(outside, 'click');
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});
		});
	},
);
