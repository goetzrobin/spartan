import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	nextMacrotask,
	pointer,
	pressOutside,
	pressOutsideTouch,
	step,
	SwipeAreaHost,
	type SwipeOptions,
	swipeUp,
	until,
} from './brn-drawer-swipe-area-testing.test';
import { find, need, settle } from './brn-drawer-testing.test';

describe('BrnDrawerSwipeArea dismissal guard, from Base UI DrawerSwipeArea.test.tsx', () => {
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

	it('re-enables outside press dismissal after opening by swipe [drw-90]', async () => {
		await withPopup();
		await swipeUp(fixture, 120, 40, { input: 'touch' });
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
		await nextMacrotask(fixture);
		pressOutside();
		await until(fixture, () => find('popup') === null);
		expect(need('swipe-area')).toHaveAttribute('data-closed', '');
	});

	it('re-enables outside press dismissal for a touch outside press after opening by swipe [drw-91]', async () => {
		await withPopup();
		await swipeUp(fixture, 120, 40, { input: 'touch' });
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
		await nextMacrotask(fixture);
		pressOutsideTouch();
		await until(fixture, () => find('popup') === null);
		expect(need('swipe-area')).toHaveAttribute('data-closed', '');
	});

	it.each([
		{ input: 'pointer', pointerType: 'mouse' },
		{ input: 'pointer', pointerType: 'pen' },
		{ input: 'touch', pointerType: 'touch' },
	] as const)(
		'does not dismiss from the $pointerType/$input click synthesized by the swipe-open release [drw-92]',
		async ({ input, pointerType }) => {
			await withPopup();
			await swipeUp(fixture, 120, 40, input === 'touch' ? { input } : { input, pointerType });
			await settle(fixture);
			expect(need('popup')).toHaveAttribute('data-open', '');
			await nextMacrotask(fixture);

			const releaseClick = new MouseEvent('click', { bubbles: true, detail: 1 });
			Object.defineProperty(releaseClick, 'pointerType', { value: pointerType });
			document.body.dispatchEvent(releaseClick);
			await nextMacrotask(fixture);

			expect(need('popup')).toHaveAttribute('data-open', '');
		},
	);

	it('allows a later click-only activation to dismiss after a swipe [drw-94]', async () => {
		await withPopup(false);
		need('outside').focus();
		await swipeUp(fixture, 120, 40);
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
		expect(need('outside')).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => find('popup') === null);
	});

	it('allows a later pointerless virtual click to dismiss when the release has no click [drw-95]', async () => {
		await withPopup(false);
		await swipeUp(fixture, 120, 40, { input: 'touch' });
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
		need('outside').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		await until(fixture, () => find('popup') === null);
	});

	it('re-enables outside press dismissal after an interrupted swipe-open gesture [drw-96]', async () => {
		await withPopup();
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 119 }, 17, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 80 }, 33, { buttons: 1 });
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
		expect(area).toHaveAttribute('data-open', '');

		pointer(area, 'pointermove', { x: 10, y: 60 }, 49, { buttons: 2 });
		await step(fixture);
		await nextMacrotask(fixture);
		pressOutside();
		await until(fixture, () => find('popup') === null);
		expect(area).toHaveAttribute('data-closed', '');
	});

	it('re-enables outside press dismissal after a context menu interrupts swipe-open [drw-97]', async () => {
		await withPopup();
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 119 }, 17, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 80 }, 33, { buttons: 1 });
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');

		pointer(area, 'pointermove', { x: 10, y: 60 }, 49, { buttons: 2 });
		await step(fixture);
		area.dispatchEvent(
			new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 10, clientY: 60 }),
		);
		await nextMacrotask(fixture);
		pressOutside();
		await until(fixture, () => find('popup') === null);
	});

	it('uses a size-based swipe threshold by default [drw-98]', async () => {
		await withPopup();
		const slowSwipe: SwipeOptions = {
			timeStepMs: 100,
			beforeRelease: () => settle(fixture),
		};
		await swipeUp(fixture, 200, 130, slowSwipe);
		await settle(fixture);
		expect(need('swipe-area')).toHaveAttribute('data-closed', '');

		await swipeUp(fixture, 200, 80, slowSwipe);
		await settle(fixture);
		expect(need('swipe-area')).toHaveAttribute('data-open', '');
	});

	it('opens on a quick flick whose only move is already released (buttons: 0) [drw-100]', async () => {
		await withPopup();
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 40 }, 16, { buttons: 0 });
		await settle(fixture);
		expect(area).toHaveAttribute('data-open', '');
		expect(area).not.toHaveAttribute('data-swiping');
		pressOutside();
		await until(fixture, () => find('popup') === null);
	});

	it('commits a released-move quick flick exactly once when a real pointerup trails it [drw-101]', async () => {
		await withPopup();
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 40 }, 16, { buttons: 0 });
		await settle(fixture);
		expect(area).toHaveAttribute('data-open', '');
		expect(host.changes).toEqual([true]);

		pointer(area, 'pointerup', { x: 10, y: 40 }, 32, { buttons: 0 });
		await settle(fixture);
		expect(area).toHaveAttribute('data-open', '');
		expect(area).not.toHaveAttribute('data-swiping');
		expect(host.changes).toEqual([true]);
	});

	it('keeps one area swiping and guarded when a sibling swipe area is destroyed mid-gesture', async () => {
		host.withSibling.set(true);
		await withPopup();
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 120 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 119 }, 17, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 10, y: 80 }, 33, { buttons: 1 });
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
		expect(need('sibling-area')).not.toHaveAttribute('data-swiping');

		host.withSibling.set(false);
		await settle(fixture);
		expect(area).toHaveAttribute('data-swiping', '');
		pressOutside();
		await nextMacrotask(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');
	});
});

describe('BrnDrawerSwipeArea trusted release click, from Base UI DrawerSwipeArea.test.tsx', () => {
	const gate = { stopPointerDown: false };
	const stopPointerDown = (event: Event) => {
		if (gate.stopPointerDown) event.stopImmediatePropagation();
	};
	let fixture: ComponentFixture<SwipeAreaHost>;

	beforeEach(async () => {
		window.addEventListener('pointerdown', stopPointerDown, true);
		fixture = TestBed.createComponent(SwipeAreaHost);
		fixture.componentInstance.withPopup.set(true);
		await settle(fixture);
	});

	afterEach(() => {
		gate.stopPointerDown = false;
		window.removeEventListener('pointerdown', stopPointerDown, true);
		fixture.destroy();
	});

	it('suppresses a trusted release click that arrives without a preceding pointerdown [drw-93]', async () => {
		await swipeUp(fixture, 120, 40);
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');

		gate.stopPointerDown = true;
		await userEvent.click(need('outside'), { force: true });
		gate.stopPointerDown = false;
		await nextMacrotask(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');

		await userEvent.click(need('outside'), { force: true });
		await until(fixture, () => find('popup') === null);
	});
});
