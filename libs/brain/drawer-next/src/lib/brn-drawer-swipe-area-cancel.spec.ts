import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pointer, step, SwipeAreaHost, touch, until } from './brn-drawer-swipe-area-testing.test';
import { find, need, settle } from './brn-drawer-testing.test';

const STILL_MS = 100;

describe('BrnDrawerSwipeArea cancelled swipes, from Base UI useSwipeDismiss.ts', () => {
	let fixture: ComponentFixture<SwipeAreaHost>;
	let host: SwipeAreaHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SwipeAreaHost);
		host = fixture.componentInstance;
		host.withPopup.set(true);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function draggedOpen(by: number, firstMove = 100, lastMove = 1000): Promise<HTMLElement> {
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 299 }, firstMove, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 300 - by }, lastMove, { buttons: 1 });
		await settle(fixture);
		expect(host.changes).toEqual([true]);
		return area;
	}

	it('closes the drawer it opened when the pointer is cancelled short of the threshold', async () => {
		const area = await draggedOpen(40);
		pointer(area, 'pointercancel', { x: 0, y: 0 }, 2000, { buttons: 0 });
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([true, false]);
	});

	it('leaves the drawer open when the pointer is cancelled past the threshold', async () => {
		const area = await draggedOpen(150);
		pointer(area, 'pointercancel', { x: 0, y: 0 }, 2000, { buttons: 0 });
		await settle(fixture);
		expect(host.changes).toEqual([true]);
		expect(need('popup')).not.toHaveAttribute('data-swiping');
	});

	it.each([
		{ name: 'closes it after a flick that came to rest', cancelledAt: 2000, changes: [true, false] },
		{ name: 'leaves it open right after a flick', cancelledAt: 120, changes: [true] },
	])('$name', async ({ cancelledAt, changes }) => {
		const area = await draggedOpen(40, 100, 116);
		pointer(area, 'pointercancel', { x: 0, y: 0 }, cancelledAt, { buttons: 0 });
		await settle(fixture);
		expect(host.changes).toEqual(changes);
	});

	it('closes the drawer it opened when the touch is cancelled short of the threshold', async () => {
		const area = need('swipe-area');
		touch(area, 'touchstart', { x: 10, y: 300 });
		await step(fixture);
		touch(area, 'touchmove', { x: 10, y: 299 });
		await step(fixture);
		touch(area, 'touchmove', { x: 10, y: 260 });
		await settle(fixture);
		expect(host.changes).toEqual([true]);

		await new Promise((resolve) => setTimeout(resolve, STILL_MS));
		touch(area, 'touchcancel', { x: 0, y: 0 });
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([true, false]);
	});
});
