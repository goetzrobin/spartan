import { need, settle } from './brn-drawer-testing.test';
import { closes, fakeOverflow, render, restoreAll, restores } from './brn-drawer-touch-testing.test';
import { fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';
import type { BrnDrawerSwipeDirection } from './model/brn-drawer-model';

afterEach(() => {
	restoreAll();
});

interface EdgeCase {
	readonly direction: BrnDrawerSwipeDirection;
	readonly axis: 'x' | 'y';
	readonly scrolled: number;
	readonly from: readonly [number, number];
	readonly to: readonly [number, number];
}

async function swipeFromScrollEdge(edge: EdgeCase) {
	const fixture = await render((host) => {
		host.direction.set(edge.direction);
		if (edge.axis === 'y') host.overflowY.set('auto');
		else host.overflowX.set('auto');
	});
	const target = need('target');
	const popup = need('popup');
	fakeOverflow(target, edge.axis, 120, 40);
	if (edge.axis === 'y') target.scrollTop = edge.scrolled;
	else target.scrollLeft = edge.scrolled;
	Object.defineProperty(popup, edge.axis === 'y' ? 'offsetHeight' : 'offsetWidth', { value: 200, configurable: true });
	restores.push(pointHitsAt(() => target));
	const [fromX, fromY] = edge.from;
	const [toX, toY] = edge.to;

	fireTouch(target, 'touchstart', [{ clientX: fromX, clientY: fromY }]);
	fireTouch(target, 'touchmove', [{ clientX: toX, clientY: toY }]);
	await settle(fixture);
	const swiping = need('backdrop').hasAttribute('data-swiping');
	fireTouch(target, 'touchend', [{ clientX: toX, clientY: toY }]);
	await settle(fixture);
	return { swiping, closes: closes(fixture.componentInstance) };
}

describe('BrnDrawerViewport swipes from a scroll edge, from Base UI DrawerViewport.test.tsx', () => {
	it('dismisses from a bottom-edge scroll container with a touch swipe up [drw-149]', async () => {
		const result = await swipeFromScrollEdge({ direction: 'up', axis: 'y', scrolled: 80, from: [0, 140], to: [0, 0] });
		expect(result).toEqual({ swiping: true, closes: [[false, 'swipe']] });
	});

	it('dismisses from a left-edge horizontal scroll container with a touch swipe right [drw-150]', async () => {
		const result = await swipeFromScrollEdge({
			direction: 'right',
			axis: 'x',
			scrolled: 0,
			from: [0, 0],
			to: [140, 0],
		});
		expect(result).toEqual({ swiping: true, closes: [[false, 'swipe']] });
	});

	it('dismisses from a right-edge horizontal scroll container with a touch swipe left [drw-151]', async () => {
		const result = await swipeFromScrollEdge({
			direction: 'left',
			axis: 'x',
			scrolled: 80,
			from: [140, 0],
			to: [0, 0],
		});
		expect(result).toEqual({ swiping: true, closes: [[false, 'swipe']] });
	});
});

async function crossAxisScroll(direction: BrnDrawerSwipeDirection, overflow: 'x' | 'y', to: readonly [number, number]) {
	const fixture = await render((host) => {
		host.direction.set(direction);
		if (overflow === 'y') host.overflowY.set('auto');
		else host.overflowX.set('auto');
	});
	const target = need('target');
	const from = overflow === 'y' ? { clientX: 0, clientY: 20 } : { clientX: 20, clientY: 0 };
	fireTouch(target, 'touchstart', [from]);
	const dispatched = fireTouch(target, 'touchmove', [{ clientX: to[0], clientY: to[1] }]);
	await settle(fixture);
	return { dispatched, swiping: need('backdrop').hasAttribute('data-swiping') };
}

describe('BrnDrawerViewport cross-axis scrollers, from Base UI DrawerViewport.test.tsx', () => {
	it('does not hijack cross-axis gestures from mixed-axis scroll containers [drw-160]', async () => {
		const fixture = await render((host) => {
			host.overflowX.set('auto');
			host.overflowY.set('auto');
		});
		const target = need('target');
		fakeOverflow(target, 'y', 120, 40);
		fakeOverflow(target, 'x', 120, 40);
		target.scrollTop = 0;
		target.scrollLeft = 40;
		restores.push(pointHitsAt(() => target));

		fireTouch(target, 'touchstart', [{ clientX: 40, clientY: 0 }]);
		fireTouch(target, 'touchmove', [{ clientX: 10, clientY: 20 }]);
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('does not block vertical scrolling in right drawers when only vertical overflow exists [drw-161]', async () => {
		expect(await crossAxisScroll('right', 'y', [0, 0])).toEqual({ dispatched: true, swiping: false });
	});

	it('does not block vertical scrolling in left drawers when only vertical overflow exists [drw-162]', async () => {
		expect(await crossAxisScroll('left', 'y', [0, 0])).toEqual({ dispatched: true, swiping: false });
	});

	it('does not block horizontal scrolling in down drawers when only horizontal overflow exists [drw-163]', async () => {
		expect(await crossAxisScroll('down', 'x', [0, 0])).toEqual({ dispatched: true, swiping: false });
	});

	it('does not block horizontal scrolling in up drawers when only horizontal overflow exists [drw-164]', async () => {
		expect(await crossAxisScroll('up', 'x', [0, 0])).toEqual({ dispatched: true, swiping: false });
	});
});
