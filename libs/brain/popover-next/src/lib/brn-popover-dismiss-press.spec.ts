import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	clickMouse,
	DismissHost,
	find,
	fire,
	get,
	moveTouch,
	pressMouse,
	reasons,
	settle,
	startTouch,
	until,
} from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

describe.each(brnChangeDetectionModes)('BrnPopover popup dismiss conformance, presses (%s)', (_mode, providers) => {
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

	it.each(['mouse', 'pen'] as const)(
		'closes on the click of an outside %s press, not on the press [dismiss-conformance-18]',
		(pointerType) => {
			const outside = get('outside');

			pressMouse(outside, {}, pointerType);
			expect(host.changes).toEqual([]);
			fire(outside, 'mouseup');
			const click = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
			outside.dispatchEvent(click);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			expect(host.changes[0]?.event).toBe(click);
		},
	);

	it('stays open when a press starts inside and is released outside [dismiss-conformance-19]', () => {
		const outside = get('outside');

		pressMouse(get('popup'));
		fire(outside, 'pointerup', { pointerType: 'mouse' });
		fire(outside, 'mouseup');
		fire(document.body, 'click', { detail: 1 });
		expect(host.changes).toEqual([]);

		clickMouse(outside);
		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it('closes on an outside click after a right-click inside the popup [dismiss-conformance-22]', async () => {
		const popup = get('popup');

		fire(popup, 'pointerdown', { pointerType: 'mouse', button: 2 });
		fire(popup, 'mousedown', { button: 2 });
		fire(popup, 'contextmenu', { button: 2 });
		await settle(fixture);
		expect(host.changes).toEqual([]);

		clickMouse(get('outside'));
		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it.each([
		{ name: 'a keyboard', pointerType: null, pressInsideFirst: false },
		{ name: 'an assistive technology', pointerType: 'mouse', pressInsideFirst: false },
		{ name: 'a scripted', pointerType: null, pressInsideFirst: true },
	] as const)(
		'closes on $name outside click without a press [dismiss-conformance-24]',
		({ pointerType, pressInsideFirst }) => {
			if (pressInsideFirst) clickMouse(get('popup'));
			const click = new MouseEvent('click', { bubbles: true, detail: 0 });
			if (pointerType !== null) Object.defineProperty(click, 'pointerType', { value: pointerType });

			get('outside').dispatchEvent(click);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		},
	);

	it('closes on an outside click whose press had only a pointerdown [dismiss-conformance-25]', () => {
		const outside = get('outside');

		fire(outside, 'pointerdown', { pointerType: 'mouse', button: 0 });
		fire(outside, 'click', { detail: 1 });

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it('closes as soon as an outside touch moves more than 10px [dismiss-conformance-29]', () => {
		const outside = get('outside');

		startTouch(outside);
		moveTouch(outside, 6);
		expect(host.changes).toEqual([]);
		moveTouch(outside, 12);

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it('stays open when a touch that starts inside the popup moves away [dismiss-conformance-34]', () => {
		const popup = get('popup');

		startTouch(popup);
		moveTouch(popup, 12);

		expect(host.changes).toEqual([]);
	});

	describe('after a press inside whose default is prevented', () => {
		beforeEach(() => {
			get('popup').addEventListener('pointerdown', (event) => {
				event.preventDefault();
			});
			pressMouse(get('popup'));
		});

		it('closes on the next outside click when no click follows the release [dismiss-conformance-27]', async () => {
			const outside = get('outside');
			fire(outside, 'pointerup', { pointerType: 'mouse' });
			fire(outside, 'mouseup');
			await new Promise((resolve) => setTimeout(resolve, 0));

			fire(outside, 'click');

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});
	});
});
