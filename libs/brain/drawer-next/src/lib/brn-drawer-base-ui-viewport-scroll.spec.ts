import { need, settle } from './brn-drawer-testing.test';
import { closes, fakeOverflow, render, restoreAll, restores } from './brn-drawer-touch-testing.test';
import { fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreAll();
	vi.restoreAllMocks();
});

function start(target: HTMLElement, clientX: number, clientY: number): void {
	restores.push(pointHitsAt(() => target));
	fireTouch(target, 'touchstart', [{ clientX, clientY }]);
}

function moveTo(target: HTMLElement, clientX: number, clientY: number, cancelable = true): boolean {
	return fireTouch(target, 'touchmove', [{ clientX, clientY }], cancelable);
}

async function verticalScroller(scrollTop: number) {
	const fixture = await render((host) => host.overflowY.set('auto'));
	const target = need('target');
	fakeOverflow(target, 'y', 120, 40);
	target.scrollTop = scrollTop;
	return { fixture, target };
}

describe('BrnDrawerViewport touch scrolling, from Base UI DrawerViewport.test.tsx', () => {
	it('prevents touchmove at scroll top when swiping down on scrollable content [drw-132]', async () => {
		const { target } = await verticalScroller(0);
		const targetMoves = vi.fn();
		target.addEventListener('touchmove', targetMoves);

		start(target, 0, 0);
		const notPrevented = moveTo(target, 0, 10);

		expect(notPrevented).toBe(false);
		expect(targetMoves).not.toHaveBeenCalled();
	});

	it('prevents touchmove at scroll bottom when swiping up on scrollable content [drw-133]', async () => {
		const fixture = await render((host) => {
			host.direction.set('up');
			host.overflowY.set('auto');
		});
		const target = need('target');
		fakeOverflow(target, 'y', 120, 40);
		target.scrollTop = 80;

		start(target, 0, 20);
		const notPrevented = moveTo(target, 0, 10);
		await settle(fixture);

		expect(notPrevented).toBe(false);
		expect(need('backdrop')).toHaveAttribute('data-swiping');
	});

	it('allows touchmove when scrolling down from scroll top [drw-143]', async () => {
		const { target } = await verticalScroller(0);
		const targetMoves = vi.fn();
		target.addEventListener('touchmove', targetMoves);

		start(target, 0, 0);
		const dispatched = moveTo(target, 0, -10);

		expect(dispatched).toBe(true);
		expect(targetMoves).toHaveBeenCalledTimes(1);
	});

	it('does not start an opposite-direction swipe from scroll bottom for down drawers with snap points [drw-144]', async () => {
		const fixture = await render((host) => {
			host.snapPoints.set(['100px', 1]);
			host.overflowY.set('auto');
		});
		const target = need('target');
		fakeOverflow(target, 'y', 120, 40);
		target.scrollTop = 80;

		start(target, 0, 40);
		const dispatched = moveTo(target, 0, 20);
		await settle(fixture);

		expect(dispatched).toBe(true);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('does not start an opposite-direction swipe from scroll right edge for right drawers [drw-146]', async () => {
		const fixture = await render((host) => {
			host.direction.set('right');
			host.overflowX.set('auto');
		});
		const target = need('target');
		fakeOverflow(target, 'x', 120, 40);
		target.scrollLeft = 80;

		start(target, 40, 0);
		const dispatched = moveTo(target, 20, 0);
		await settle(fixture);

		expect(dispatched).toBe(true);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('starts swipe-to-dismiss after a scrollable container reaches the dismiss edge [drw-147]', async () => {
		const { fixture, target } = await verticalScroller(30);

		start(target, 0, 30);
		const firstDispatched = moveTo(target, 0, 40);
		await settle(fixture);
		expect(firstDispatched).toBe(true);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
		target.scrollTop = 0;
		const secondDispatched = moveTo(target, 0, 50);
		await settle(fixture);

		expect(secondDispatched).toBe(false);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
	});

	it('dismisses from a top-edge scroll container with a touch swipe down [drw-148]', async () => {
		const { fixture, target } = await verticalScroller(0);

		start(target, 0, 0);
		moveTo(target, 0, 140);
		await settle(fixture);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
		fireTouch(target, 'touchend', [{ clientX: 0, clientY: 140 }]);
		await settle(fixture);

		expect(closes(fixture.componentInstance)).toEqual([[false, 'swipe']]);
	});

	it('allows horizontal swipe dismiss from a vertical scroll container [drw-153]', async () => {
		const fixture = await render((host) => {
			host.direction.set('right');
			host.overflowY.set('auto');
		});
		const target = need('target');
		fakeOverflow(target, 'y', 120, 40);
		target.scrollTop = 20;

		start(target, 0, 20);
		moveTo(target, 20, 20);
		await settle(fixture);

		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
	});
});

async function crossAxisScroller() {
	const fixture = await render((host) => {
		host.direction.set('right');
		host.overflowY.set('auto');
	});
	const target = need('target');
	fakeOverflow(target, 'y', 120, 40);
	return { fixture, target };
}

describe('BrnDrawerViewport touch axis slop, from Base UI DrawerViewport.test.tsx', () => {
	it('does not prevent a sub-slop first touchmove over cross-axis scrollable content [drw-154]', async () => {
		const { target } = await crossAxisScroller();

		start(target, 100, 100);

		expect(moveTo(target, 100, 97)).toBe(true);
		expect(moveTo(target, 100, 60)).toBe(true);
	});

	it('claims the gesture once the drawer axis passes the slop over cross-axis scrollable content [drw-155]', async () => {
		const { target } = await crossAxisScroller();

		start(target, 100, 100);

		expect(moveTo(target, 103, 101)).toBe(true);
		expect(moveTo(target, 112, 101)).toBe(false);
	});

	it('yields the gesture when the browser commits to a native cross-axis scroll [drw-156]', async () => {
		const { target } = await crossAxisScroller();

		start(target, 100, 100);
		moveTo(target, 100, 97);
		moveTo(target, 100, 96, false);

		expect(moveTo(target, 140, 96)).toBe(true);
	});

	it('does not lock vertical swipe after minor cross-axis jitter in down drawers [drw-159]', async () => {
		const fixture = await render((host) => host.overflowX.set('auto'));
		const target = need('target');
		fakeOverflow(target, 'x', 120, 40);
		target.scrollLeft = 0;

		start(target, 0, 0);
		moveTo(target, 4, 3);
		moveTo(target, 4, 28);
		await settle(fixture);

		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
	});

	it('leaves pinch-zoom touchmove to the browser [drw-189]', async () => {
		const fixture = await render();
		const popup = need('popup');
		restores.push(pointHitsAt(() => document.body));

		fireTouch(popup, 'touchstart', [{ clientX: 0, clientY: 100 }]);
		const dispatched = fireTouch(popup, 'touchmove', [
			{ clientX: 0, clientY: 80 },
			{ clientX: 20, clientY: 80 },
		]);
		await settle(fixture);

		expect(dispatched).toBe(true);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('prevents page scrolling for a non-overflowing touch scroll container [drw-190]', async () => {
		await render((host) => host.overflowY.set('auto'));
		const target = need('target');
		fakeOverflow(target, 'y', 200, 100);

		start(target, 0, 100);
		fakeOverflow(target, 'y', 100, 100);

		expect(moveTo(target, 0, 80)).toBe(false);
		expect(moveTo(target, 0, 60, false)).toBe(true);
	});

	it('keeps a claimed scroll-edge swipe moving through non-cancelable events [drw-191]', async () => {
		const { target } = await verticalScroller(0);
		const parentMoves = vi.fn();
		document.body.addEventListener('touchmove', parentMoves);
		restores.push(() => document.body.removeEventListener('touchmove', parentMoves));

		start(target, 0, 100);
		moveTo(target, 0, 120);
		parentMoves.mockClear();

		expect(moveTo(target, 0, 130, false)).toBe(true);
		expect(parentMoves).not.toHaveBeenCalled();
		expect(moveTo(target, 0, 140)).toBe(false);
	});

	it('does not claim a stationary touch in overflowing content [drw-192]', async () => {
		const { target } = await verticalScroller(0);

		start(target, 0, 100);

		expect(moveTo(target, 0, 100)).toBe(true);
	});
});
