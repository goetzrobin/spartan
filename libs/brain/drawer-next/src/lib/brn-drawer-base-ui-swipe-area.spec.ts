import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pointer, step, swipe, SwipeAreaHost, swipeUp, touch } from './brn-drawer-swipe-area-testing.test';
import { need, settle } from './brn-drawer-testing.test';

describe('BrnDrawerSwipeArea opening, from Base UI DrawerSwipeArea.test.tsx', () => {
	let fixture: ComponentFixture<SwipeAreaHost>;
	let host: SwipeAreaHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SwipeAreaHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function withPopup(modal = true): Promise<void> {
		host.withPopup.set(true);
		host.modal.set(modal);
		await settle(fixture);
	}

	it('opens the drawer when swiped in the open direction [drw-74]', async () => {
		expect(need('swipe-area')).toHaveAttribute('data-closed', '');
		await swipeUp(fixture, 120, 40);
		expect(need('swipe-area')).toHaveAttribute('data-open', '');
	});

	it('does not open when the swipe direction never locks to the open direction [drw-75]', async () => {
		await swipe(fixture, need('swipe-area'), { x: 10, y: 120 }, { x: 70, y: 118 });
		expect(need('swipe-area')).toHaveAttribute('data-closed', '');
		expect(host.changes).toEqual([]);
	});

	it('prevents default pointer down for non-touch swipes [drw-76]', () => {
		const notCancelled = pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		expect(notCancelled).toBe(false);
		pointer(need('swipe-area'), 'pointercancel', { x: 10, y: 120 }, 2, { buttons: 0 });
	});

	it('does not open the drawer when disabled [drw-77]', async () => {
		host.disabled.set(true);
		await settle(fixture);
		await swipeUp(fixture, 120, 40);
		expect(need('swipe-area')).toHaveAttribute('data-closed', '');
	});

	it('respects custom swipeDirection [drw-78]', async () => {
		host.direction.set('left');
		await settle(fixture);
		await swipe(fixture, need('swipe-area'), { x: 120, y: 10 }, { x: 40, y: 10 });
		expect(need('swipe-area')).toHaveAttribute('data-open', '');
	});

	it('does not prevent a non-cancelable pointer start [drw-85]', async () => {
		const event = new Event('pointerdown', { bubbles: true, cancelable: false });
		Object.defineProperties(event, {
			pointerType: { value: 'mouse' },
			pointerId: { value: 1 },
			button: { value: 0 },
			buttons: { value: 1 },
			clientX: { value: 0 },
			clientY: { value: 0 },
		});
		const preventDefault = vi.spyOn(event, 'preventDefault');
		const dispatched = need('swipe-area').dispatchEvent(event);
		await step(fixture);
		expect(dispatched).toBe(true);
		expect(event.defaultPrevented).toBe(false);
		expect(preventDefault).not.toHaveBeenCalled();
		pointer(need('swipe-area'), 'pointercancel', { x: 0, y: 0 }, 2, { buttons: 0 });
	});

	it('ignores compatibility touch pointer gestures with real displacement [drw-86]', async () => {
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 0, y: 120 }, 1, { buttons: 1, pointerType: 'touch' });
		pointer(area, 'pointermove', { x: 0, y: 40 }, 2, { buttons: 1, pointerType: 'touch' });
		pointer(area, 'pointerup', { x: 0, y: 40 }, 3, { buttons: 0, pointerType: 'touch' });
		pointer(area, 'pointercancel', { x: 0, y: 40 }, 4, { buttons: 0, pointerType: 'touch' });
		await step(fixture);
		expect(host.changes).toEqual([]);

		pointer(area, 'pointerdown', { x: 10, y: 120 }, 5, { buttons: 1 });
		pointer(area, 'pointercancel', { x: 10, y: 120 }, 6, { buttons: 0 });
		await step(fixture);
		expect(area).toHaveAttribute('data-closed', '');
		expect(area).not.toHaveAttribute('data-swiping');
	});

	it('opens the drawer when swiped with touch events [drw-88]', async () => {
		await withPopup();
		await swipeUp(fixture, 120, 40, { input: 'touch' });
		await settle(fixture);
		expect(need('swipe-area')).toHaveAttribute('data-open', '');
		expect(need('popup')).toHaveAttribute('data-open', '');
	});

	it('applies data-swiping during an active swipe gesture [drw-89]', async () => {
		await swipeUp(fixture, 120, 40, {
			beforeRelease: () => {
				expect(need('swipe-area')).toHaveAttribute('data-swiping', '');
			},
		});
		expect(need('swipe-area')).not.toHaveAttribute('data-swiping');
	});

	it('opens on a quick flick that lands its whole travel in a single touch move [drw-102]', async () => {
		const area = need('swipe-area');
		touch(area, 'touchstart', { x: 10, y: 120 }, 1);
		await step(fixture);
		touch(area, 'touchmove', { x: 10, y: 40 }, 17);
		await step(fixture);
		touch(area, 'touchend', { x: 10, y: 40 }, 33);
		await settle(fixture);
		expect(area).toHaveAttribute('data-open', '');
	});

	it('does not open on an in-place press-release without movement [drw-103]', async () => {
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 120 }, 16, { buttons: 0 });
		await step(fixture);
		pointer(area, 'pointerup', { x: 10, y: 120 }, 32, { buttons: 0 });
		await settle(fixture);
		expect(area).toHaveAttribute('data-closed', '');
		expect(host.changes).toEqual([]);
	});

	it('does not open a horizontal drawer on a stationary pointer move [drw-104]', async () => {
		host.direction.set('left');
		await settle(fixture);
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 100, y: 10 }, 1, { buttons: 1 });
		pointer(area, 'pointermove', { x: 100, y: 10 }, 2, { buttons: 1 });
		await step(fixture);
		expect(host.changes).toEqual([]);
		pointer(area, 'pointerup', { x: 100, y: 10 }, 3, { buttons: 0 });
		await step(fixture);
		expect(host.changes).toEqual([]);
	});
});
