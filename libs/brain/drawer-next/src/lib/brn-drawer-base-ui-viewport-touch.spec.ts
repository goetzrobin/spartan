import { brnTouch } from '@spartan-ng/brain/testing';
import { need, settle } from './brn-drawer-testing.test';
import {
	closes,
	fakeOverflow,
	render,
	restoreAll,
	restores,
	swipe,
	TOUCH_STEP_MS,
} from './brn-drawer-touch-testing.test';
import { fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreAll();
	vi.restoreAllMocks();
});

describe('BrnDrawerViewport document touch listener, from Base UI DrawerViewport.test.tsx', () => {
	it('registers the non-passive document touchmove listener only while open [drw-105]', async () => {
		const active = new Set<EventListenerOrEventListenerObject>();
		const add = window.addEventListener.bind(window);
		const remove = window.removeEventListener.bind(window);
		vi.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
			if (type === 'touchmove' && typeof options === 'object' && options.passive === false) active.add(listener);
			add(type, listener, options);
		});
		vi.spyOn(window, 'removeEventListener').mockImplementation((type, listener, options) => {
			if (type === 'touchmove') active.delete(listener);
			remove(type, listener, options);
		});
		const fixture = await render((host) => {
			host.open.set(false);
			host.keepMounted.set(true);
		});
		expect(active.size).toBe(0);

		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(active.size).toBe(1);

		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(active.size).toBe(0);
	});
});

describe('BrnDrawerViewport data-brn-swipe-ignore axis values, from Base UI DrawerViewport.test.tsx', () => {
	it.each([
		['down', 'y', { clientX: 100, clientY: 140 }],
		['right', 'x', { clientX: 140, clientY: 100 }],
	] as const)(
		'ignores %s touch swipes from elements with the drawer axis value "%s" [drw-119]',
		async (direction, axis, end) => {
			const fixture = await render((host) => {
				host.direction.set(direction);
				host.ignore.set(axis);
			});
			const target = need('target');

			expect(swipe(target, [end])).toEqual([true]);
			await settle(fixture);
			expect(need('backdrop')).not.toHaveAttribute('data-swiping');
			fireTouch(target, 'touchend', [end]);
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);
		},
	);

	it.each([
		['down', 'x', { clientX: 103, clientY: 101 }, { clientX: 140, clientY: 104 }],
		['right', 'y', { clientX: 101, clientY: 103 }, { clientX: 104, clientY: 140 }],
	] as const)(
		'hands cross-axis drags in %s drawers to elements with the value "%s" [drw-120]',
		async (direction, axis, ambiguous, crossAxis) => {
			const fixture = await render((host) => {
				host.direction.set(direction);
				host.ignore.set(axis);
			});
			const target = need('target');
			const popup = need('popup');
			const targetMoves = vi.fn();
			target.addEventListener('touchmove', targetMoves);

			expect(swipe(target, [ambiguous, crossAxis])).toEqual([true, true]);
			await settle(fixture);
			expect(targetMoves).toHaveBeenCalledTimes(2);
			expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('0px');
			expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
			fireTouch(target, 'touchend', [crossAxis]);
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);
		},
	);

	it.each(['marked', 'scrollable'] as const)(
		'does not swipe or settle snap points while a %s cross-axis target handles the drag [drw-121]',
		async (kind) => {
			const fixture = await render((host) => {
				host.snapPoints.set([200, 360]);
				if (kind === 'marked') host.ignore.set('x');
				if (kind === 'scrollable') host.overflowX.set('auto');
			});
			const target = need('target');
			if (kind === 'scrollable') fakeOverflow(target, 'x', 400, 100);
			const crossAxis = { clientX: 140, clientY: 104 };

			expect(swipe(target, [{ clientX: 103, clientY: 101 }, crossAxis])).toEqual([true, true]);
			await settle(fixture);
			expect(need('backdrop')).not.toHaveAttribute('data-swiping');
			expect(need('popup')).not.toHaveAttribute('data-swiping');
			fireTouch(target, 'touchend', [crossAxis]);
			await settle(fixture);

			expect(fixture.componentInstance.snapChanges).toEqual([]);
		},
	);

	it.each([
		[
			'down',
			'x',
			[
				{ clientX: 101, clientY: 103 },
				{ clientX: 102, clientY: 140 },
				{ clientX: 102, clientY: 200 },
			],
		],
		[
			'right',
			'y',
			[
				{ clientX: 103, clientY: 101 },
				{ clientX: 140, clientY: 102 },
				{ clientX: 200, clientY: 102 },
			],
		],
	] as const)(
		'still swipes %s drawers from elements with the cross-axis value "%s" [drw-122]',
		async (direction, axis, points) => {
			const fixture = await render((host) => {
				host.direction.set(direction);
				host.ignore.set(axis);
			});
			const target = need('target');

			expect(swipe(target, points, 1000)).toEqual([true, false, false]);
			fireTouch(target, 'touchend', [points[2]], true, 1000 + TOUCH_STEP_MS * 4);
			await settle(fixture);

			expect(closes(fixture.componentInstance)).toEqual([[false, 'swipe']]);
		},
	);

	it('keeps an ancestor that ignores all directions in effect over a nested axis value [drw-123]', async () => {
		const fixture = await render((host) => {
			host.outerIgnore.set('');
			host.ignore.set('x');
		});
		const target = need('target');
		const end = { clientX: 100, clientY: 140 };

		expect(swipe(target, [end])).toEqual([true]);
		fireTouch(target, 'touchend', [end]);
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
	});
});

describe('BrnDrawerViewport touch targets, from Base UI DrawerViewport.test.tsx', () => {
	it('falls back to the viewport when a touch event has no element target [drw-186]', async () => {
		const fixture = await render();
		const popup = need('popup');
		restores.push(pointHitsAt(() => popup));
		const touchStart = new Event('touchstart', { bubbles: true, cancelable: true });
		Object.defineProperty(touchStart, 'touches', {
			configurable: true,
			value: [brnTouch({ identifier: 1, target: popup, clientX: 0, clientY: 100 })],
		});
		touchStart.composedPath = () => [window];

		popup.dispatchEvent(touchStart);
		await settle(fixture);
		fireTouch(popup, 'touchmove', [{ clientX: 0, clientY: 140 }]);
		await settle(fixture);

		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
	});
});
