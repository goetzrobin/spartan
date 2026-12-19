import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DismissHost, clickMouse, fire, outsideTarget, reasons, until } from './brn-dialog-dismiss-testing.test';
import { backdrops, brnDialogChangeDetectionModes, find } from './brn-dialog-testing';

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
	},
);
