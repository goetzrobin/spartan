import { need, settle } from './brn-drawer-testing.test';
import { fakeOverflow, render, restoreAll, swipe } from './brn-drawer-touch-testing.test';
import { fireTouch } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreAll();
});

describe('BrnDrawerViewport claimed drags, from Base UI DrawerViewport.test.tsx', () => {
	it('keeps tracking the finger when a claimed drag returns inside the slop [drw-157]', async () => {
		const fixture = await render((host) => {
			host.direction.set('right');
			host.overflowY.set('auto');
		});
		const target = need('target');
		const popup = need('popup');
		fakeOverflow(target, 'y', 120, 40);
		fakeOverflow(target, 'x', 40, 40);

		swipe(target, [
			{ clientX: 120, clientY: 100 },
			{ clientX: 150, clientY: 100 },
		]);
		await settle(fixture);
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('30px');

		const inSlopMoveDispatched = fireTouch(target, 'touchmove', [{ clientX: 103, clientY: 100 }]);
		await settle(fixture);
		expect(inSlopMoveDispatched).toBe(false);
		expect(Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-x'))).toBeLessThan(0);

		fireTouch(target, 'touchend', [{ clientX: 103, clientY: 100 }]);
		await settle(fixture);
	});

	it('keeps driving a claimed drag through a non-cancelable touchmove [drw-158]', async () => {
		const fixture = await render((host) => {
			host.direction.set('right');
			host.overflowY.set('auto');
		});
		const target = need('target');
		const popup = need('popup');
		fakeOverflow(target, 'y', 120, 40);
		fakeOverflow(target, 'x', 40, 40);

		swipe(target, [
			{ clientX: 150, clientY: 100 },
			{ clientX: 200, clientY: 100 },
		]);
		await settle(fixture);
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('50px');

		fireTouch(target, 'touchmove', [{ clientX: 250, clientY: 100 }], false);
		await settle(fixture);
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('100px');

		const laterMoveDispatched = fireTouch(target, 'touchmove', [{ clientX: 300, clientY: 100 }]);
		await settle(fixture);
		expect(laterMoveDispatched).toBe(false);
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('150px');

		fireTouch(target, 'touchend', [{ clientX: 300, clientY: 100 }]);
		await settle(fixture);
	});
});
