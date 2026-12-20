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
	it('stays open when a press starts outside and is released inside [dismiss-conformance-20]', () => {
		const outside = get('outside');

		pressMouse(outside);
		fire(get('popup'), 'pointerup', { pointerType: 'mouse' });
		fire(get('popup'), 'mouseup');
		fire(document.body, 'click', { detail: 1 });
		expect(host.changes).toEqual([]);

		clickMouse(outside);
		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it('ignores only the first outside click after a press is dragged out [dismiss-conformance-21]', () => {
		const outside = get('outside');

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
		])(
			'ignores only an outside click right after the press is $name outside [dismiss-conformance-26]',
			async ({ end }) => {
				const outside = get('outside');
				end(outside);

				fire(outside, 'click');
				expect(host.changes).toEqual([]);

				await new Promise((resolve) => setTimeout(resolve, 0));
				fire(outside, 'click');
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			},
		);
	});
});
