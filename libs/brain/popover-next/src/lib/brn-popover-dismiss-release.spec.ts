import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	clickMouse,
	DismissHost,
	find,
	fire,
	get,
	pressMouse,
	reasons,
	until,
} from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

describe.each(brnChangeDetectionModes)('BrnPopover popup dismiss conformance, releases (%s)', (_mode, providers) => {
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
	])('stays open on an outside click after $name while open [dismiss-conformance-28]', ({ press }) => {
		const outside = get('outside');

		press(outside);
		fire(outside, 'click', { detail: 1 });
		expect(host.changes).toEqual([]);

		clickMouse(outside);
		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});
});
